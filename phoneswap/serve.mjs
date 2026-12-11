#!/usr/bin/env node
// The shop's dev server: static files from site/, and the real API from
// src/http/routes.mjs, backed by the in-memory store.
//
//   node serve.mjs            ->  http://localhost:8080
//
// The older dev-server.mjs previews the previous prototype (three hard-coded
// listings and its own risk engine). This one runs the actual product, so the
// browser and the tests exercise one implementation of the rules.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { route } from './src/http/routes.mjs';
import { memoryStore } from './src/store/index.mjs';
import { phones, deliveryFees } from './src/data/seed.mjs';

const PORT = Number(process.env.PORT || 8080);
const SITE = path.join(import.meta.dirname, 'site');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const store = memoryStore();

// Seed it. A preview with an empty queue teaches nobody anything, so the store
// starts with the same fixtures the tests use: three listed phones, and a
// handful that the rules would hold.
async function seed() {
  const { fraudFixtures } = await import('./src/data/seed.mjs');
  const { intakeListing } = await import('./src/core/intake.mjs');
  for (const p of phones) {
    if (p.status !== 'listed') continue;
    await store.createListing({ ...p, idempotency_key: `seed_${p.id}` });
  }
  // A few realistic held listings, submitted through the real intake path so
  // their holds carry the evidence the gate actually produced.
  const attempts = [
    {
      model: 'iPhone 13', storage: '128GB', grade: 'B', price: 190000,
      township: 'Chan Aye Thar San', seller_id: 'sel_kyaw',
      description: 'Owner is abroad. Deposit first and I will send it. Call 09 771 234 567.',
      imei: '356938035643809',
      challenge: { code: 'A1B2C3', expiresAt: '2099-01-01T00:00:00Z' },
    },
    {
      model: 'Samsung Galaxy S21', storage: '128GB', grade: 'A', price: 160000,
      township: 'Maha Aung Myay', seller_id: 'sel_moe',
      description: 'Cheap, must sell today. Message me on telegram @quickphone.',
      imei: '490154203237518',
      challenge: { code: 'D4E5F6', expiresAt: '2020-01-01T00:00:00Z' },
    },
    {
      model: 'iPhone 12', storage: '64GB', grade: 'C', price: 690000,
      township: 'Pyigyitagon', seller_id: 'sel_chan',
      description: 'Battery replaced last year, screen original. Meet at the shop.',
      imei: '356938035643809',
      challenge: { code: 'G7H8I9', expiresAt: '2099-01-01T00:00:00Z' },
    },
  ];
  for (const [i, a] of attempts.entries()) {
    try {
      await intakeListing({ store, raw: a, idempotencyKey: `seed_hold_${i}` });
    } catch (err) {
      console.error('seed hold failed', a.model, err.message);
    }
  }
  void fraudFixtures;
  console.log(`seeded ${phones.filter((p) => p.status === 'listed').length} listed, ${deliveryFees.length} township fees`);
}

const readBody = (req) =>
  new Promise((resolve) => {
    let b = '';
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 512_000) { b = ''; return; }
      b += c;
    });
    req.on('end', () => {
      if (size > 512_000) return resolve({ __tooLarge: true });
      if (!b) return resolve({});
      try { resolve(JSON.parse(b)); } catch { resolve({ __badJson: true }); }
    });
  });

const send = (res, status, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(status, {
    'content-type': type,
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type, idempotency-key, x-session-id',
    'cache-control': 'no-store',
  });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};

/** Serve a file from site/, refusing anything that escapes the directory. */
function serveStatic(pathname, res) {
  const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const full = path.join(SITE, rel);
  const root = path.resolve(SITE);
  if (!path.resolve(full).startsWith(root + path.sep) && path.resolve(full) !== root) {
    send(res, 403, { error: 'forbidden' });
    return;
  }
  fs.readFile(full, (err, buf) => {
    if (err) {
      // A clean 404 page beats a stack trace in a preview.
      fs.readFile(path.join(SITE, '404.html'), (e2, fallback) => {
        if (e2) return send(res, 404, { error: 'not_found', path: pathname });
        send(res, 404, fallback, TYPES['.html']);
      });
      return;
    }
    send(res, 200, buf, TYPES[path.extname(full)] || 'application/octet-stream');
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'OPTIONS') {
    return send(res, 204, '');
  }

  if (url.pathname.startsWith('/api/')) {
    const body = req.method === 'GET' || req.method === 'HEAD' ? {} : await readBody(req);
    if (body.__tooLarge) return send(res, 413, { error: 'body_too_large', message: 'That body is too big.' });
    if (body.__badJson) return send(res, 400, { error: 'bad_json', message: 'The body is not valid JSON.' });
    const out = await route(
      { method: req.method || 'GET', path: req.url || '/', body, headers: /** @type {any} */ (req.headers) },
      { store },
    );
    return send(res, out.status, out.body);
  }

  return serveStatic(url.pathname, res);
});

await seed();
server.listen(PORT, '0.0.0.0', () => {
  console.log(`PhoneSwap on http://localhost:${PORT}`);
  console.log(`  /            the shop`);
  console.log(`  /ops.html    hold queue and inspection`);
});
