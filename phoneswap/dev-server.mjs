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
import { assess, bandOf } from './site/lib/risk.mjs';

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
    imei:'353918052211372', condition:'Fair, small dent', township:'Pyigyitagon',
    description:'Works fine, dent on the corner. Come and test it first.', age:95 },
];
let listings = samples.map(l => {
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
const readBody = req => new Promise(r => { let b=''; req.on('data', c => b+=c);
  req.on('end', () => { try { r(JSON.parse(b || '{}')); } catch { r({}); } }); });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return send(res, 204, '');

  // ---- API ----
  if (url.pathname === '/api/listings' && req.method === 'GET')
    return send(res, 200, { listings: listings.slice().reverse() });

  if (url.pathname === '/api/listings' && req.method === 'POST') {
    const b = await readBody(req);
    const price = Number(b.price), imei = String(b.imei || '').replace(/\D/g,'');
    if (!b.model || !Number.isFinite(price) || price < 10000)
      return send(res, 400, { error:'invalid' });

    const blocked = reports.filter(r => r.phone && r.phone === b.phone).length >= 2;
    const a = assess({ price, guideMedian:Number(b.guideMedian)||0, imei,
      description:b.description, accountAgeDays:0, phone:b.phone,
      meetupOk:b.meetupOk !== false, photosOriginal:b.photosOriginal !== false },
      { blockedPhones: blocked ? [b.phone] : [] });
    const refused = a.signals.some(s => s.id === 'advance' || s.id === 'blocked_phone');
    const row = { id:crypto.randomUUID(), model:b.model, storage:b.storage||'', color:b.color||'',
      price, township:b.township||'—', imei, description:b.description||'', phone:b.phone,
      risk_score:a.score, risk_band:a.band.id };
    listings.push(row);
    return send(res, refused ? 422 : 201, {
      id:row.id, score:a.score, band:a.band, signals:a.signals,
      refusedReason: refused ? 'This listing asks for payment before inspection, which our rules do not allow.' : null,
    });
  }

  if (url.pathname === '/api/report' && req.method === 'POST') {
    const b = await readBody(req);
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
  let p = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = path.join(ROOT, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(ROOT)) return send(res, 403, 'forbidden', 'text/plain');
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'not found', 'text/plain');
    send(res, 200, buf, TYPES[path.extname(file)] || 'application/octet-stream');
  });
});

server.listen(PORT, '0.0.0.0', () =>
  console.log(`PhoneSwap preview on http://0.0.0.0:${PORT}`));
