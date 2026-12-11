// Local preview server. NOT part of the deployment — it exists so the whole
// app can be tried in a browser with no Cloudflare account:
//
//   node dev-server.mjs          ->  http://localhost:8080
//
// It serves site/ and implements the three API routes in memory, using the same
// risk engine the Worker uses, so what you see here is what the deployed site
// does. The one thing it cannot do is call Workers AI; /api/chat says so
// instead of pretending.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { assess, guideFor, hardStopOf } from './site/lib/risk.mjs';

const ROOT = path.join(import.meta.dirname, 'site');
const PORT = Number(process.env.PORT || 8080);
const TYPES = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8',
  '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.ico':'image/x-icon' };

const samples = [
  { id:'a1', model:'iPhone 12', storage:'128GB', color:'Blue', price:780000, guide:850000,
    imei:'356938035643809', condition:'Used 14 months, battery 89%', township:'Chan Aye Thar San',
    description:'Small scratch on the back, screen perfect. Meet at Diamond Plaza, can show receipt.', age:420 },
  { id:'a2', model:'Samsung Galaxy S21', storage:'256GB', color:'Phantom Grey', price:520000, guide:600000,
    imei:'490154203237518', condition:'Good, minor wear', township:'Maha Aung Myay',
    description:'Selling because I upgraded. Meet at Yadanar Mall, open to inspection.', age:260 },
  { id:'a3', model:'Redmi Note 11', storage:'64GB', color:'Graphite', price:295000, guide:310000,
    imei:'353918052211378', condition:'Fair, small dent', township:'Pyigyitagon',
    description:'Works fine, dent on the corner. Come and test it first.', age:95 },
];
const listings = samples.map(l => {
  const a = assess({ price:l.price, guideMedian:l.guide, imei:l.imei, description:l.description,
    accountAgeDays:l.age, meetupOk:true, photosOriginal:true }, {});
  return { ...l, risk_score:a.score, risk_band:a.band.id };
});
const reports = [];

const send = (res, code, body, type='application/json') => {
  res.writeHead(code, { 'content-type': type, 'access-control-allow-origin':'*',
    'access-control-allow-headers':'content-type', 'cache-control':'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
// Read a JSON body, safely.
// Returns { body } on success or { tooLarge:true } when the client sent more
// than the cap. It must NOT destroy the socket: that gives the caller a broken
// pipe instead of a status code, so a 2 MB post looked like a network failure
// rather than a clear "413, your body is too big".
const LIMIT = 512_000;
const readBody = req => new Promise(resolve => {
  let b = ''; let size = 0; let tooLarge = false;
  req.on('data', c => {
    size += c.length;
    if (size > LIMIT) {
      tooLarge = true;
      b = '';                        // stop accumulating; still drain the stream
      return;
    }
    b += c;
  });
  req.on('end', () => {
    if (tooLarge) return resolve({ tooLarge: true });
    try {
      const v = JSON.parse(b || '{}');
      // Only an object is a valid body. "null", "[1,2,3]" and 42 are not.
      resolve({ body: v && typeof v === 'object' && !Array.isArray(v) ? v : {} });
    } catch { resolve({ body: {} }); }
  });
  req.on('error', () => resolve({ body: {} }));
});

const server = http.createServer(async (req, res) => {
 try {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return send(res, 204, '');

  // ---- API ----
  if (url.pathname === '/api/listings' && req.method === 'GET')
    return send(res, 200, { listings: listings.slice().reverse() });

  if (url.pathname === '/api/listings' && req.method === 'POST') {
    const { body: b, tooLarge } = await readBody(req);
    if (tooLarge) return send(res, 413, { error:'body_too_large' });
    const price = Number(b.price), imei = String(b.imei || '').replace(/\D/g,'');
    if (!b.model || !Number.isFinite(price) || price < 10000 || price > 500_000_000)
      return send(res, 400, { error:'invalid' });

    const blocked = reports.filter(r => r.phone && r.phone === b.phone).length >= 2;
    // Same rule as the Worker: the guide is ours, not the client's.
    const a = assess({ price, guideMedian:guideFor(b.model), imei,
      description:b.description, accountAgeDays:0, phone:b.phone,
      meetupOk:b.meetupOk !== false, photosOriginal:b.photosOriginal !== false },
      { blockedPhones: blocked ? [b.phone] : [] });
    const stop = hardStopOf(a.signals);
    const refused = !!stop;
    const cut = (v, n) => String(v ?? '').slice(0, n);
    const row = { id:crypto.randomUUID(), model:cut(b.model,120), storage:cut(b.storage,32), color:cut(b.color,32),
      price, township:cut(b.township,64) || '—', imei:imei.slice(0,20), description:cut(b.description,4000), phone:cut(b.phone,32),
      risk_score:a.score, risk_band:a.band.id };
    if (listings.length >= 500) return send(res, 429, { error:'listing_limit' });
    listings.push(row);
    return send(res, refused ? 422 : 201, {
      id:row.id, score:a.score, band:a.band, signals:a.signals,
      refusedReason: stop ? stop.reason : null,
    });
  }

  if (url.pathname === '/api/report' && req.method === 'POST') {
    const { body: b, tooLarge } = await readBody(req);
    if (tooLarge) return send(res, 413, { error:'body_too_large' });
    const l = listings.find(x => x.id === b.listingId);
    if (!l) return send(res, 404, { error:'not_found' });
    reports.push({ phone:l.phone, reason:b.reason });
    return send(res, 201, { ok:true });
  }

  if (url.pathname === '/api/chat' && req.method === 'POST') {
    // Honest refusal beats a fake answer.
    return send(res, 503, { error:'no_ai',
      message:'The assistant needs Cloudflare Workers AI, which is not available in local preview. Deploy with the AI binding to enable it. Everything else on this page works.' });
  }

  // ---- static ----
  const p = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = path.join(ROOT, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(ROOT)) return send(res, 403, 'forbidden', 'text/plain');
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'not found', 'text/plain');
    send(res, 200, buf, TYPES[path.extname(file)] || 'application/octet-stream');
  });
  } catch (e) {
    // A bad request must never take the server down. This one did, once.
    console.error('handler error:', e.message);
    if (!res.headersSent) send(res, 500, { error: 'server_error' });
  }
});

server.listen(PORT, '0.0.0.0', () =>
  console.log(`PhoneSwap preview on http://0.0.0.0:${PORT}`));
