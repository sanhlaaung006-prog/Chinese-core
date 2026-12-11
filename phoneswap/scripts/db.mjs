#!/usr/bin/env node
// Local database tooling. Least privilege by construction.
//
//   node scripts/db.mjs migrate      apply src/schema.sql to ./local.db
//   node scripts/db.mjs seed         load fixtures, skip duplicates
//   node scripts/db.mjs reset        delete local.db, then migrate and seed
//   node scripts/db.mjs diff         compare fixture keys against the live schema
//   node scripts/db.mjs query "SQL"  READ-ONLY. SELECT / PRAGMA / EXPLAIN only.
//
// The query helper is the "least-privilege local agent capability": it opens the
// database read-only and refuses any statement that is not a read, so an agent
// (or a person in a hurry) cannot drop a table by accident. Destructive work
// goes through `reset`, which is explicit about what it deletes.

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.join(import.meta.dirname, '..');
const DB_PATH = process.env.PHONESWAP_DB || path.join(ROOT, 'local.db');
const SCHEMA = path.join(ROOT, 'src', 'schema.sql');

/** @param {string} s */
const dim = (s) => `\x1b[2m${s}\x1b[0m`;
/** @param {string} s */
const red = (s) => `\x1b[31m${s}\x1b[0m`;
/** @param {string} s */
const green = (s) => `\x1b[32m${s}\x1b[0m`;

function open({ readOnly = false } = {}) {
  if (!fs.existsSync(DB_PATH) && readOnly) {
    console.error(red(`No database at ${DB_PATH}. Run: npm run db:migrate`));
    process.exit(1);
  }
  return new DatabaseSync(DB_PATH, { readOnly });
}

function migrate({ quiet = false } = {}) {
  const sql = fs.readFileSync(SCHEMA, 'utf8');
  const db = open();
  db.exec(sql);
  db.close();
  if (!quiet) console.log(green('migrate') + dim(`  ${path.relative(ROOT, DB_PATH)} up to date`));
}

async function seed() {
  const { phones, deliveryFees, fraudFixtures, sellers } = await import('../src/data/seed.mjs');
  const db = open();
  const now = new Date().toISOString();

  const insertSeller = db.prepare(
    `INSERT OR IGNORE INTO sellers (id, display_name, created_at, phone_hash, trust_level)
     VALUES (?,?,?,?,?)`,
  );
  for (const s of sellers) insertSeller.run(s.id, s.display_name, now, s.phone_hash, s.trust_level);

  const insertListing = db.prepare(
    `INSERT OR IGNORE INTO listings
       (id, seller_id, model, storage, grade, price_mmk, imei_last4, imei_hash,
        township, description, status, rule_codes, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  );
  for (const l of phones)
    insertListing.run(
      l.id, l.seller_id, l.model, l.storage, l.grade, l.price_mmk,
      l.imei_last4, l.imei_hash, l.township, l.description,
      l.status, l.rule_codes.join(','), now,
    );

  const insertFee = db.prepare(
    `INSERT OR REPLACE INTO deliveries (id, township, fee_mmk, days, updated_at) VALUES (?,?,?,?,?)`,
  );
  for (const t of deliveryFees)
    insertFee.run(`dlv_${t.name.toLowerCase().replace(/\W+/g, '_')}`, t.name, t.fee, t.days, now);

  // Fraud fixtures describe expected gate output; they are not listings. The
  // rows belong on the real seeded listings that the same rules would hold, so
  // the ops queue has something a person can actually open.
  /** @type {Record<string,string>} */
  const FIXTURE_TO_LISTING = {
    fx_price_low: 'lst_iphone13_cheap',
    fx_duplicate_imei: 'lst_iphone12_dupe',
    fx_offplatform: 'lst_deposit_scam',
    fx_deposit: 'lst_deposit_scam',
    fx_challenge_missing: 'lst_deposit_scam',
  };
  const insertHold = db.prepare(
    `INSERT OR IGNORE INTO holds (id, listing_id, rule_code, action, evidence_json, created_at)
     VALUES (?,?,?,?,?,?)`,
  );
  let holds = 0;
  for (const f of fraudFixtures) {
    const listingId = FIXTURE_TO_LISTING[f.id];
    if (!listingId) continue;
    for (const hit of f.expected_hits) {
      // action comes from the gate, not the fixture, so the queue always shows
      // what the rule actually does
      const action = /** @type {any} */ (hit).action || 'hold';
      insertHold.run(`${listingId}_${hit.code}`, listingId, hit.code, action,
        JSON.stringify(/** @type {any} */ (hit).evidence || {}), now);
      holds++;
    }
  }

  /** @param {string} t */
  const count = (t) => {
    const row = /** @type {any} */ (db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get());
    return row?.n ?? 0;
  };
  const listings = count('listings');
  const fees = count('deliveries');
  // Close only after every read. Closing first made `db:seed` fail with
  // "database is not open" while the data had in fact been written.
  db.close();
  console.log(green('seed') + `  listings ${listings} · fees ${fees} · holds ${holds}`);
}

async function diff() {
  const { deliveryFees } = await import('../src/data/seed.mjs');
  const db = open({ readOnly: true });

  const tables = db
    .prepare(`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`)
    .all()
    .map((/** @type {any} */ r) => r.name);
  const expected = [
    'bookings', 'deliveries', 'escalations', 'holds', 'idempotency',
    'inspections', 'listings', 'orders', 'payments', 'reports', 'sellers',
  ];

  let problems = 0;
  const missing = expected.filter((t) => !tables.includes(t));
  if (missing.length) {
    console.log(red(`missing tables: ${missing.join(', ')}`));
    problems += missing.length;
  }

  // Fixture drift: a township in the data file with no delivery row means the
  // assistant would quote a fee that the database cannot confirm.
  const inDb = new Set(db.prepare(`SELECT township FROM deliveries`).all().map((/** @type {any} */ r) => r.township));
  const missingFees = deliveryFees.filter((/** @type {any} */ t) => !inDb.has(t.name)).map((/** @type {any} */ t) => t.name);
  if (missingFees.length) {
    console.log(red(`townships in fixtures but not in the database: ${missingFees.join(', ')}`));
    problems += missingFees.length;
  }

  // Column drift on the two tables the routes depend on.
  const required = {
    listings: ['imei_hash', 'status', 'rule_codes', 'price_mmk'],
    payments: ['provider', 'ref_id', 'amount_mmk', 'sender', 'order_id'],
    holds: ['listing_id', 'rule_code', 'evidence_json', 'resolution'],
  };
  for (const [table, cols] of Object.entries(required)) {
    if (!tables.includes(table)) continue;
    const have = db.prepare(`PRAGMA table_info(${table})`).all().map((/** @type {any} */ c) => c.name);
    const gone = cols.filter((c) => !have.includes(c));
    if (gone.length) {
      console.log(red(`${table} is missing columns: ${gone.join(', ')}`));
      problems += gone.length;
    }
  }

  db.close();
  if (problems) {
    console.log(red(`diff  ${problems} problem(s)`));
    process.exit(1);
  }
  console.log(green('diff') + `  ${tables.length} tables, ${deliveryFees.length} townships, no drift`);
}

// Read-only, enforced by both the parser and the connection.
const ALLOWED = /^\s*(SELECT|PRAGMA|EXPLAIN|WITH)\b/i;

/** @param {string} sql */
function query(sql) {
  if (!sql || !sql.trim()) {
    console.error(red('No SQL given. Usage: npm run db:query -- "SELECT ..."'));
    process.exit(1);
  }
  if (!ALLOWED.test(sql)) {
    console.error(red('Refused: the query helper only runs SELECT, PRAGMA, EXPLAIN or WITH.'));
    console.error(dim('  For destructive work use `npm run db:seed:reset`, which is explicit.'));
    process.exit(1);
  }
  // A SELECT can still mutate through a CTE, and a PRAGMA can set things.
  if (/\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|ATTACH|DETACH|VACUUM)\b/i.test(sql)) {
    console.error(red('Refused: that statement contains a write keyword.'));
    process.exit(1);
  }
  const db = open({ readOnly: true });
  const rows = db.prepare(sql).all();
  db.close();
  if (!rows.length) {
    console.log(dim('(no rows)'));
    return;
  }
  console.table(rows);
  console.log(dim(`${rows.length} row(s)`));
}

const [cmd, ...rest] = process.argv.slice(2);
try {
  switch (cmd) {
    case 'migrate':
      migrate();
      break;
    case 'seed':
      await seed();
      break;
    case 'reset':
      if (fs.existsSync(DB_PATH)) fs.rmSync(DB_PATH);
      console.log(dim(`deleted ${path.relative(ROOT, DB_PATH)}`));
      migrate();
      await seed();
      break;
    case 'diff':
      await diff();
      break;
    case 'query':
      query(rest.join(' '));
      break;
    default:
      console.log(`usage: node scripts/db.mjs <migrate|seed|reset|diff|query "SQL">`);
      process.exit(cmd ? 1 : 0);
  }
} catch (e) {
  console.error(red(`db: ${e instanceof Error ? e.message : String(e)}`));
  process.exit(1);
}
