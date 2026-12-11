// GET  /api/listings            -> published listings, newest first
// POST /api/listings            -> create. Scored server-side; the client's score is ignored.

import { assess, bandOf, imeiValid } from '../../site/lib/risk.mjs';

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
            risk_score, risk_band, created_at
       FROM listings WHERE status = 'active'
      ORDER BY created_at DESC LIMIT 60`
  ).all();
  return json({ listings: results || [] });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'no_db' }, 503);
  let b;
  try { b = await request.json(); } catch { return json({ error: 'bad_json' }, 400); }

  // --- required fields, checked the same way twice ---
  const model = String(b.model || '').trim();
  const price = Number(b.price);
  if (!model) return json({ error: 'model_required' }, 400);
  if (!Number.isFinite(price) || price < 10000 || price > 500_000_000)
    return json({ error: 'price_invalid' }, 400);
  if (model.length > 120) return json({ error: 'model_too_long' }, 400);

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

  const assessment = assess({
    price, guideMedian: Number(b.guideMedian) || 0, imei,
    description: b.description, accountAgeDays: Number(b.accountAgeDays),
    photosOriginal: b.photosOriginal !== false, meetupOk: b.meetupOk !== false,
    phone: b.phone,
  }, { blockedPhones, knownImeis });

  // A listing that asks for money up front is refused before it is stored.
  const hardStopIds = assessment.signals
    .filter(s => s.id === 'advance' || s.id === 'blocked_phone').map(s => s.id);
  const hardStop = hardStopIds.length > 0;
  const refusalText = hardStopIds.includes('blocked_phone')
    ? 'This phone number is linked to listings other buyers have reported. New listings from it are not accepted until our team reviews it.'
    : 'This listing asks for money before an in-person inspection, which our rules do not allow.';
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
