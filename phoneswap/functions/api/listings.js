// GET  /api/listings            -> published listings, newest first
// POST /api/listings            -> create. Scored server-side; the client's score is ignored.

import { assess, imeiValid, guideFor, hardStopOf } from '../../site/lib/risk.mjs';
import { readJson } from '../_lib/body.mjs';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
const json = (o, s = 200) => new Response(JSON.stringify(o), {
  status: s, headers: { 'content-type': 'application/json', ...cors },
});

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: cors });
}

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ error: 'no_db', message: 'Set up D1 to enable listings.' }, 503);
  const { results } = await env.DB.prepare(
    `SELECT id, model, storage, color, price, mmk, imei_last4, condition, township,
            risk_score, risk_band, created_at, description
       FROM listings WHERE status = 'active'
      ORDER BY created_at DESC LIMIT 60`
  ).all();
  return json({ listings: results || [] });
}

export async function onRequestPost({ request, env }) {
  // Validate before touching the database. Checking env.DB first meant a
  // malformed request was answered "503 no database", which hid every
  // validation bug behind a deployment problem.
  const { body: b, error, status: badStatus } = await readJson(request);
  if (error) return json({ error }, badStatus);

  // --- required fields, checked the same way twice ---
  const model = String(b.model || '').trim();
  const price = Number(b.price);
  if (!model) return json({ error: 'model_required' }, 400);
  if (!Number.isFinite(price) || price < 10000 || price > 500_000_000)
    return json({ error: 'price_invalid' }, 400);
  if (model.length > 120) return json({ error: 'model_too_long' }, 400);

  if (!env.DB) return json({ error: 'no_db' }, 503);

  const imei = String(b.imei || '').replace(/\D/g, '');
  // We store only the last four. The full IMEI is the owner's identifier and does
  // not belong in a marketplace database; the buyer checks the rest at the meetup.
  const imeiLast4 = imei.slice(-4) || null;

  // --- look up the cheat signals the client cannot supply ---
  let blockedPhones = [], knownImeis = [];
  try {
    const bl = await env.DB.prepare(`SELECT phone FROM reports GROUP BY phone HAVING COUNT(*) >= 2 LIMIT 500`).all();
    blockedPhones = (bl.results || []).map(r => r.phone);
    if (imei) {
      const dup = await env.DB.prepare(`SELECT 1 FROM listings WHERE imei_hash = ? LIMIT 1`)
        .bind(await sha256(imei)).first();
      if (dup) knownImeis = [imei];
    }
  } catch { /* a fresh database has no reports table yet */ }

  // The guide comes from the engine's own table, never from the client. A seller
  // who could post their own median could make any price look fair.
  const assessment = assess({
    price, guideMedian: guideFor(model), imei,
    description: b.description, accountAgeDays: Number(b.accountAgeDays),
    photosOriginal: b.photosOriginal !== false, meetupOk: b.meetupOk !== false,
    phone: b.phone,
  }, { blockedPhones, knownImeis });

  // A listing that asks for money up front is refused before it is stored.
  const stop = hardStopOf(assessment.signals);
  const hardStop = !!stop;
  const refusalText = stop ? stop.reason : null;
  const status = hardStop ? 'refused' : 'active';

  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO listings (id, model, storage, color, price, mmk, imei_last4, imei_hash,
       condition, township, description, risk_score, risk_band, status, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(
    id, model, String(b.storage || ''), String(b.color || ''), price,
    Math.round(price) + ' Ks', imeiLast4, imei ? await sha256(imei) : null,
    String(b.condition || ''), String(b.township || ''), String(b.description || '').slice(0, 2000),
    assessment.score, assessment.band.id, status, new Date().toISOString()
  ).run();

  return json({
    id, status,
    score: assessment.score, band: assessment.band,
    signals: assessment.signals,
    imeiValid: imei ? imeiValid(imei) : null,
    refusedReason: hardStop ? refusalText : null,
  }, status === 'refused' ? 422 : 201);
}

const sha256 = async s => [...new Uint8Array(
  await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
)].map(b => b.toString(16).padStart(2, '0')).join('');
