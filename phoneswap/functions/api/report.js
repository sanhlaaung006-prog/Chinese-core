// POST /api/report { listingId, reason, detail }
// Reporting is free and anonymous. Two independent reports on the same number
// moves it onto the blocked list that the risk engine checks.

import { readJson } from '../_lib/body.mjs';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (o, s = 200) => new Response(JSON.stringify(o), {
  status: s, headers: { 'content-type': 'application/json', ...cors },
});

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: cors });
}

const REASONS = ['stolen', 'advance_fee', 'fake_imei', 'not_as_described', 'abusive', 'other'];

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'no_db' }, 503);
  const { body: b, error, status: badStatus } = await readJson(request);
  if (error) return json({ error }, badStatus);

  const reason = REASONS.includes(b.reason) ? b.reason : 'other';
  const id = String(b.listingId || '').trim();
  if (!id) return json({ error: 'listing_required' }, 400);

  const row = await env.DB.prepare(`SELECT phone, imei_hash FROM listings WHERE id = ?`).bind(id).first();
  if (!row) return json({ error: 'not_found' }, 404);

  await env.DB.prepare(
    `INSERT INTO reports (id, listing_id, phone, imei_hash, reason, detail, created_at)
     VALUES (?,?,?,?,?,?,?)`
  ).bind(crypto.randomUUID(), id, row.phone || null, row.imei_hash || null,
         reason, String(b.detail || '').slice(0, 1000), new Date().toISOString()).run();

  return json({ ok: true, message: 'Thank you. Reports are reviewed and repeat offenders are blocked.' }, 201);
}
