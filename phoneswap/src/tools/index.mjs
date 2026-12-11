// The agent tool registry.
//
// Six tools. Four read, two write. Every call goes through the same pipeline:
//
//   intent allowlist  ->  rate limit  ->  validate args  ->  run
//        ->  validate output  ->  redacted audit log
//
// The allowlist is per intent, not per session. A "browse" intent cannot call
// book_inspection no matter what the user types, because a request to book is a
// different intent with a different confirmation.
//
// Audit logs record a hash of the arguments, never the arguments. A phone number
// in a log is a data breach waiting for a backup to leak.

import { ToolError, validateArgs, validateOutput, looksLikeInjection } from './validate.mjs';
import { hashValue } from '../store/index.mjs';
import { benchmark, estimateTradeIn } from '../core/pricing.mjs';
import { findTownship, COURIER_VALUE_LIMIT } from '../data/townships.mjs';
import { judgeInspection, inspectionGate } from '../core/inspection.mjs';
import { settleOrder } from '../core/escrow.mjs';
import { normalize } from '../support/normalize.mjs';

/** Intents, and the tools each is allowed to reach. */
export const INTENT_TOOLS = /** @type {Record<string, string[]>} */ ({
  browse: ['search_inventory', 'get_device_report', 'estimate_trade_in', 'get_delivery_fee'],
  price: ['search_inventory', 'estimate_trade_in', 'get_device_report'],
  // search_inventory is here because a user names a model, not an internal id.
  // Resolving that name is a read, and the inspection intent needs it to reach
  // get_device_report at all.
  inspection: ['search_inventory', 'get_device_report', 'book_inspection', 'get_delivery_fee'],
  delivery: ['get_delivery_fee', 'search_inventory'],
  payment: ['escalate_to_human'], // payment questions are a person's job, always
  dispute: ['escalate_to_human', 'get_device_report'],
  other: ['search_inventory', 'get_device_report', 'estimate_trade_in', 'get_delivery_fee'],
});

/** Per-session rate limits. Writes are far tighter than reads. */
export const RATE_LIMITS = {
  search_inventory: { max: 30, windowMs: 60_000 },
  get_device_report: { max: 30, windowMs: 60_000 },
  estimate_trade_in: { max: 20, windowMs: 60_000 },
  get_delivery_fee: { max: 30, windowMs: 60_000 },
  book_inspection: { max: 3, windowMs: 3_600_000 },
  escalate_to_human: { max: 5, windowMs: 3_600_000 },
};

/* ------------------------------------------------------------------ schemas */

const S = /** @type {const} */ ({
  search_inventory: {
    query: { type: 'string', max: 80 },
    township: { type: 'string', max: 64 },
    max_price: { type: 'int', min: 0, max: 500_000_000 },
    min_price: { type: 'int', min: 0, max: 500_000_000 },
    limit: { type: 'int', min: 1, max: 20 },
  },
  get_device_report: {
    listing_id: { type: 'string', required: true, min: 3, max: 64, pattern: /^[A-Za-z0-9_-]+$/ },
  },
  estimate_trade_in: {
    model: { type: 'string', required: true, min: 2, max: 80 },
    storage: { type: 'string', max: 8 },
    condition: { type: 'string', enum: ['A', 'B', 'C'] },
  },
  get_delivery_fee: {
    township: { type: 'string', max: 64 },
    order_total: { type: 'int', min: 0, max: 500_000_000 },
  },
  book_inspection: {
    slot_id: { type: 'string', required: true, min: 3, max: 64, pattern: /^[A-Za-z0-9_-]+$/ },
    contact: { type: 'string', required: true, min: 6, max: 32 },
    idempotency_key: { type: 'string', required: true, min: 8, max: 80, pattern: /^[A-Za-z0-9_.:-]+$/ },
  },
  escalate_to_human: {
    reason: {
      type: 'string',
      required: true,
      enum: ['dispute', 'refund', 'icloud_lock', 'paid_claim', 'other'],
    },
    conversation_id: { type: 'string', required: true, min: 3, max: 64, pattern: /^[A-Za-z0-9_.:-]+$/ },
    detail: { type: 'string', max: 500 },
  },
});

/* ------------------------------------------------------------------ the runner */

/**
 * @typedef {{ sessionId:string, intent:string, now?:number }} Session
 * @typedef {{
 *   tool:string, args_hash:string, status:'ok'|'error', error?:string,
 *   latency_ms:number, at:string,
 * }} AuditEntry
 */

/**
 * Build a tool runner bound to a store and an audit sink.
 *
 * @param {{ store:any, audit?:(e:AuditEntry)=>void, now?:()=>number }} deps
 */
export function createTools({ store, audit, now = () => Date.now() }) {
  /** @type {Map<string, {count:number, reset:number}>} */
  const buckets = new Map();
  /** @type {AuditEntry[]} */
  const log = [];

  /** @param {string} sessionId @param {string} tool */
  const checkRate = (sessionId, tool) => {
    const limit = RATE_LIMITS[/** @type {keyof typeof RATE_LIMITS} */ (tool)];
    if (!limit) return;
    const key = `${sessionId}:${tool}`;
    const t = now();
    const bucket = buckets.get(key);
    if (!bucket || bucket.reset <= t) {
      buckets.set(key, { count: 1, reset: t + limit.windowMs });
      return;
    }
    if (bucket.count >= limit.max) {
      throw new ToolError('rate_limited', 'Too many requests in this conversation. Try again shortly.', {
        retryable: true,
      });
    }
    bucket.count++;
  };

  /**
   * @param {Session} session
   * @param {string} tool
   * @param {unknown} rawArgs
   * @param {(args:any)=>Promise<any>} run
   */
  const call = async (session, tool, rawArgs, run) => {
    const started = now();
    const argsHash = hashValue(JSON.stringify(rawArgs ?? {}));
    /** @param {'ok'|'error'} status @param {string} [error] */
    const entry = (status, error) => {
      /** @type {AuditEntry} */
      const e = {
        tool,
        args_hash: argsHash,
        status,
        latency_ms: Math.max(0, now() - started),
        at: new Date(started).toISOString(),
      };
      if (error) e.error = error;
      log.push(e);
      audit?.(e);
    };

    try {
      const allowed = INTENT_TOOLS[session.intent] || INTENT_TOOLS.other || [];
      if (!allowed.includes(tool))
        throw new ToolError('tool_not_allowed', `A ${session.intent} question cannot use ${tool}.`);

      checkRate(session.sessionId, tool);

      const schema = /** @type {import('./validate.mjs').Schema} */ (S[/** @type {keyof typeof S} */ (tool)]);
      if (!schema) throw new ToolError('unknown_tool', `No tool named ${tool}.`);
      const args = validateArgs(schema, rawArgs, tool);
      const result = await run(args);
      entry('ok');
      return result;
    } catch (e) {
      const err = /** @type {ToolError} */ (e);
      entry('error', err.code || 'unknown');
      throw e;
    }
  };

  /* ------------------------------------------------------------------ reads */

  /**
   * @param {Session} session
   * @param {{query?:string, township?:string, max_price?:number, min_price?:number, limit?:number}} args
   */
  const search_inventory = (session, args = {}) =>
    call(session, 'search_inventory', args, async (a) => {
      /** @type {any[]} */
      const all = await store.listListings({ status: 'listed', limit: 200 });
      const q = normalize(a.query).toLowerCase();
      const township = a.township ? findTownship(a.township) : null;
      if (a.township && !township) {
        // Saying "no results" for an unknown township would look like empty stock.
        return validateOutput(['items', 'count', 'note'], {
          items: [],
          count: 0,
          note: `I do not have delivery information for "${a.township}". Ask me about a Mandalay township.`,
        }, 'search_inventory');
      }
      // An injection in a search box is a signal, not a query.
      if (q && looksLikeInjection(q)) throw new ToolError('prompt_injection', 'That search contains instructions a tool must not follow.');

      let items = all;
      if (q) {
        // A model name is a phrase, not a bag of words: "iphone 12" must not
        // match an iPhone 13, and "nokia" must match nothing at all rather than
        // falling through to the full catalogue.
        const terms = q.split(/\s+/).filter(Boolean);
        items = items.filter((l) => {
          const hay = `${l.model} ${l.storage} ${l.description}`.toLowerCase();
          return terms.every((term) => hay.includes(term));
        });
      }
      if (township) items = items.filter((l) => l.township === township.name);
      if (a.max_price !== undefined) items = items.filter((l) => l.price_mmk <= a.max_price);
      if (a.min_price !== undefined) items = items.filter((l) => l.price_mmk >= a.min_price);
      items = items.slice(0, a.limit || 8);

      return validateOutput(['items', 'count'], {
        count: items.length,
        items: items.map((l) => ({
          listing_id: l.id,
          model: l.model,
          storage: l.storage,
          grade: l.grade,
          price_mmk: l.price_mmk,
          township: l.township,
        })),
        // Quoted verbatim by the assistant, so the number always has a source.
        note: items.length ? null : 'Nothing matches that within the listed stock.',
      }, 'search_inventory');
    });

  /**
   * @param {Session} session
   * @param {{listing_id:string}} args
   */
  const get_device_report = (session, args) =>
    call(session, 'get_device_report', args, async (a) => {
      const listing = await store.getListing(a.listing_id);
      if (!listing) throw new ToolError('not_found', 'No listing with that id.', { retryable: false });
      const inspection = await store.getInspection?.(listing.id);
      const verdict = inspection
        ? judgeInspection(inspection.answers || {})
        : { complete: false, missing: [], failed: [], unknown: [], score: 0 };
      const gateResult = inspectionGate(verdict);
      const bench = benchmark({ model: listing.model, storage: listing.storage, grade: listing.grade });

      return validateOutput(['listing_id', 'model', 'price_mmk', 'inspection_complete', 'inspection_score', 'median'], {
        listing_id: listing.id,
        model: listing.model,
        storage: listing.storage,
        grade: listing.grade,
        price_mmk: listing.price_mmk,
        township: listing.township,
        status: listing.status,
        inspection_complete: verdict.complete,
        inspection_score: verdict.score,
        inspection_missing: verdict.missing,
        inspection_failed: verdict.failed,
        can_list: gateResult.ok,
        // A median of 0 means "unknown". The assistant must say so rather than
        // quoting a comparison it does not have.
        median: bench.known ? bench.median : 0,
        assumptions: bench.assumptions,
      }, 'get_device_report');
    });

  /**
   * @param {Session} session
   * @param {{model:string, storage?:string, condition?:string}} args
   */
  const estimate_trade_in = (session, args) =>
    call(session, 'estimate_trade_in', args, async (a) => {
      const estimate = estimateTradeIn({ model: a.model, storage: a.storage, grade: a.condition || 'B' });
      return validateOutput(['ok', 'low', 'high', 'assumptions'], {
        ...estimate,
        // Never a single number, and never without its caveats attached.
        note: estimate.ok
          ? 'A range, not an offer. The final number needs the phone in hand.'
          : 'I do not have a benchmark for that model, so I will not guess a price.',
      }, 'estimate_trade_in');
    });

  /**
   * @param {Session} session
   * @param {{township:string, order_total?:number}} args
   */
  const get_delivery_fee = (session, args) =>
    call(session, 'get_delivery_fee', args, async (a) => {
      // An empty or unknown township is a valid question with an honest answer,
      // not a failed call. Throwing here made the assistant say "something on my
      // side failed", which blames the tool for the user's wording.
      const town = a.township ? findTownship(a.township) : null;
      if (!town) {
        return validateOutput(['found'], {
          found: false,
          township: a.township,
          note: 'I have no delivery fee for that township, so I will not invent one. Within Mandalay I can quote: Chan Aye Thar San, Maha Aung Myay, Aung Myay Thar San, Pyigyitagon, Amarapura, Patheingyi.',
        }, 'get_delivery_fee');
      }
      if (a.order_total !== undefined && a.order_total > COURIER_VALUE_LIMIT) {
        return validateOutput(['found', 'needs_human'], {
          found: true,
          township: town.name,
          needs_human: true,
          note: `Over ${COURIER_VALUE_LIMIT.toLocaleString('en-US')} kyat the courier prices by value, so a person has to quote this one.`,
        }, 'get_delivery_fee');
      }
      return validateOutput(['found', 'fee_mmk', 'days'], {
        found: true,
        township: town.name,
        township_mm: town.mm,
        fee_mmk: town.fee,
        days: town.days,
        note: town.fee === 0 ? 'No delivery charge; collect in person.' : null,
      }, 'get_delivery_fee');
    });

  /* ----------------------------------------------------------------- writes */

  /**
   * @param {Session} session
   * @param {{slot_id:string, contact:string, idempotency_key:string}} args
   */
  const book_inspection = (session, args) =>
    call(session, 'book_inspection', args, async (a) => {
      // A phone number in a booking is needed for the reminder, so it is stored
      // hashed. The tool returns the booking, never the number back.
      const contactHash = hashValue(a.contact);
      const existing = await store.getIdempotency(`booking:${a.idempotency_key}`);
      if (existing) return { .../** @type {any} */ (existing), replayed: true };

      const booking = await store.addBooking?.({
        slot_id: a.slot_id,
        contact_hash: contactHash,
        idempotency_key: a.idempotency_key,
      });
      const result = validateOutput(['booking_id', 'slot_id', 'status'], {
        booking_id: booking?.id || `bk_${contactHash.slice(0, 8)}`,
        slot_id: a.slot_id,
        status: 'booked',
        note: 'Bring the phone charged, and your own SIM card to test the tray.',
      }, 'book_inspection');
      await store.putIdempotency(`booking:${a.idempotency_key}`, result);
      return result;
    });

  /**
   * Mandatory for disputes, refunds, iCloud locks and "I already paid" claims.
   * The route enforces that; this tool is what gets called.
   * @param {Session} session
   * @param {{reason:string, conversation_id:string, detail?:string}} args
   */
  const escalate_to_human = (session, args) =>
    call(session, 'escalate_to_human', args, async (a) => {
      const key = `escalation:${a.conversation_id}:${a.reason}`;
      const existing = await store.getIdempotency(key);
      if (existing) return { .../** @type {any} */ (existing), replayed: true };
      const record = await store.addEscalation?.({
        conversation_id: a.conversation_id,
        reason: a.reason,
        detail: String(a.detail || '').slice(0, 500),
      });
      const result = validateOutput(['escalated', 'reason', 'reference'], {
        escalated: true,
        reason: a.reason,
        reference: record?.id || `esc_${a.conversation_id.slice(0, 6)}`,
        // The assistant says this, and it is true: nobody is watching live.
        note: 'A person will pick this up. I cannot resolve disputes, refunds, activation locks or payment claims myself.',
      }, 'escalate_to_human');
      await store.putIdempotency(key, result);
      return result;
    });

  return {
    search_inventory,
    get_device_report,
    estimate_trade_in,
    get_delivery_fee,
    book_inspection,
    escalate_to_human,
    /** The audit trail, already redacted. */
    auditLog: () => log.slice(),
    /** Test seam: reset rate limit buckets without rebuilding the registry. */
    _resetLimits: () => buckets.clear(),
  };
}
