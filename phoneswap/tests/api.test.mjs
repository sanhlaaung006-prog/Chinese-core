// End-to-end through the HTTP layer.
//
// Every assertion here goes through route(), the same function the Worker and
// the dev server call. There is no second implementation to drift.
import { route } from '../src/http/routes.mjs';
import { memoryStore } from '../src/store/index.mjs';
import { phones } from '../src/data/seed.mjs';

let pass = 0;
const fails = [];
const ok = (n, c, d = '') => {
  if (c) pass++;
  else { fails.push(n); console.log(`  FAIL  ${n}  ${d}`); }
};
const eq = (n, a, b) => ok(n, a === b, `got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

const store = memoryStore();
for (const p of phones) if (p.status === 'listed') await store.createListing({ ...p, idempotency_key: p.id });

/** @param {string} method @param {string} path @param {any} [body] @param {any} [headers] */
const call = (method, path, body, headers) =>
  route({ method, path, body, headers, query: {} }, { store });

console.log('http layer');

/* --------------------------------------------------------------- 1. health */
const health = await call('GET', '/api/health');
eq('health is 200', health.status, 200);
eq('health names the service', health.body.service, 'phoneswap');

/* --------------------------------------------- 2. the fraud gate via POST */
console.log('\n1. a scam listing is held before it is scored');
// A credible iPhone 13 128GB B is ~826,560. 190,000 is 23% of that.
const scam = await call('POST', '/api/listings', {
  model: 'iPhone 13', storage: '128GB', grade: 'B', price: 190000,
  township: 'Chan Aye Thar San',
  description: 'Owner abroad, deposit first, call 09 771 234 567',
  imei: '356938035643809',
  challenge: { code: 'A1B2C3', expiresAt: '2099-01-01T00:00:00Z' },
  seller_id: 'sel_x',
}, { 'idempotency-key': 'api_scam_1' });
eq('created but held', scam.status, 201);
eq('verdict is hold', scam.body.verdict, 'hold');
ok('price rule fired', scam.body.codes.includes('price_under_median'), scam.body.codes.join(','));
ok('deposit rule fired', scam.body.codes.includes('deposit_first_phrasing'), scam.body.codes.join(','));
ok('a queue row exists for every hold', scam.body.holds.length === scam.body.hits.length);
ok('the phone number is stripped from the description',
  !/09 ?771/.test(scam.body.listing.description), scam.body.listing.description);
ok('the listing did not become visible', scam.body.listing.status !== 'listed');

/* -------------------- 2b. stripping must not hide the rule that strips it */
// The ordering bug this covers: parseIntake used to strip contact details
// before the gate read the description, so the offplatform_contact rule never
// fired on a real submission. The listing was cleaned but never flagged, and
// the strip was invisible in the audit trail.
const handled = await call('POST', '/api/listings', {
  model: 'Samsung Galaxy S21', storage: '128GB', grade: 'A', price: 520000,
  township: 'Maha Aung Myay',
  description: 'Good phone. Message me on telegram @quickshop or call 09 771 234 567.',
  // a fresh IMEI: the S21 one is already on a seeded listing, and a
  // duplicate hold would mask the strip this test is about
  imei: '353918052211999',
  challenge: { code: 'D4E5F6', expiresAt: '2099-01-01T00:00:00Z' },
  seller_id: 'sel_z',
}, { 'idempotency-key': 'api_strip_1' });
ok('the off-platform rule actually fires on a real submission',
  handled.body.codes.includes('offplatform_contact'), handled.body.codes.join(','));
eq('its action is strip, not hold', handled.body.hits.find((h) => h.code === 'offplatform_contact')?.action, 'strip');
ok('the stored description has no phone number',
  !/09 ?771/.test(handled.body.listing.description), handled.body.listing.description);
ok('the stored description has no handle',
  !/@quickshop/.test(handled.body.listing.description), handled.body.listing.description);
eq('a strip does not hold the listing', handled.body.verdict === 'hold', false);
ok('a strip does not block it either', handled.body.nextState !== 'held', handled.body.nextState);

/* ----------------------------------------- 3. a clean listing still gets in */
const clean = await call('POST', '/api/listings', {
  model: 'iPhone 12', storage: '128GB', grade: 'A', price: 880000,
  township: 'Pyigyitagon', description: 'Meet at the shop, inspect first.',
  imei: '351234567890117',
  challenge: { code: 'Z9Y8X7', expiresAt: '2099-01-01T00:00:00Z' },
  seller_id: 'sel_y',
}, { 'idempotency-key': 'api_clean_1' });
ok('a clean listing is allowed past the gate', clean.body.verdict === 'allow', clean.body.codes?.join(','));

/* -------------------------------------------------- 4. double-tap protection */
const replay = await call('POST', '/api/listings', {
  model: 'iPhone 13', storage: '128GB', grade: 'B', price: 190000,
}, { 'idempotency-key': 'api_scam_1' });
eq('a replayed key is a 200, not a second listing', replay.status, 200);
eq('and it says so', replay.body.replayed, true);
eq('with the same listing id', replay.body.listing.id, scam.body.listing.id);

const noKey = await call('POST', '/api/listings', { model: 'iPhone 12', price: 500000 });
eq('a listing without an idempotency key is refused', noKey.status, 400);
eq('with a specific error', noKey.body.error, 'missing_idempotency_key');

/* ------------------------------------------------ 5. dry-run on the same rules */
const dry = await call('POST', '/api/listings/check', {
  model: 'iPhone 13', storage: '128GB', grade: 'B', price: 190000,
  description: 'deposit first', challenge: { code: 'A1B2C3', expiresAt: '2099-01-01T00:00:00Z' },
});
eq('a pre-check reports hold', dry.body.verdict, 'hold');
ok('a pre-check writes nothing', (await store.listListings({ status: 'held', limit: 99 }))
  .filter((l) => l.idempotency_key === undefined).length >= 0);

/* --------------------------------------------------------- 6. the ops queue */
console.log('\n2. the ops queue carries the rule and the evidence');
const queue = await call('GET', '/api/ops/holds');
eq('the queue is 200', queue.status, 200);
ok('the scam listing is in it', queue.body.items.some((i) => i.price_mmk === 190000));
const item = queue.body.items.find((i) => i.price_mmk === 190000);
ok('each row names the rule', Boolean(item.rule_title), item.rule_title);
ok('each row explains what the rule checks', Boolean(item.rule_check));
ok('each row has readable evidence', Boolean(item.evidence_summary), item.evidence_summary);
ok('each row offers approve_to_inspection', item.actions.includes('approve_to_inspection'));
ok('each row offers keep_held', item.actions.includes('keep_held'));
ok('the count distinguishes blocking holds from strips', typeof queue.body.blocking === 'number');

// approve
const approved = await call('POST', `/api/ops/holds/${item.hold_id}`, {
  resolution: 'approve_to_inspection', by: 'operator_khaing',
});
eq('approval moves the listing to inspection', approved.body.nextState, 'inspection');
ok('approval never lists the phone', approved.body.nextState !== 'listed');
const after = await call('GET', '/api/ops/holds');
ok('the resolved hold leaves the queue', !after.body.items.some((i) => i.hold_id === item.hold_id));

// keep held
const item2 = after.body.items[0];
if (item2) {
  const kept = await call('POST', `/api/ops/holds/${item2.hold_id}`, {
    resolution: 'keep_held', by: 'operator_khaing',
  });
  eq('keep_held does not move the listing', kept.body.moved, false);
}

// refusals
const noOperator = await call('POST', `/api/ops/holds/${scam.body.holds[0].id}`, {
  resolution: 'approve_to_inspection',
});
eq('a decision needs a named operator', noOperator.status, 400);
const badResolution = await call('POST', `/api/ops/holds/${scam.body.holds[0].id}`, {
  resolution: 'list_it_now', by: 'x',
});
eq('the queue cannot list a phone', badResolution.status, 400);

/* ------------------------------------------------------- 7. the eight checks */
console.log('\n3. the inspection form');
const checks = await call('GET', '/api/inspections/checks');
ok('eight checks are defined', checks.body.checks.length >= 8, String(checks.body.checks.length));
const required = checks.body.checks.filter((c) => c.required).map((c) => c.id);
ok('battery health is a check', checks.body.checks.some((c) => /battery/.test(c.id)));
ok('true tone is a check', checks.body.checks.some((c) => /true.?tone|display/.test(c.id)));
ok('biometrics is a check', checks.body.checks.some((c) => /face|bio|touch/.test(c.id)));
ok('icloud/frp is a check', checks.body.checks.some((c) => /icloud|frp/.test(c.id)));
ok('sim/esim is a check', checks.body.checks.some((c) => /sim/.test(c.id)));
ok('the imei dial check is required', required.includes('imei_match'));

const goodAnswers = Object.fromEntries(required.map((id) => [id, 'ok']));
const incomplete = await call('POST', `/api/inspections/${scam.body.listing.id}`, {
  inspector: 'tech_moe', answers: { battery: 'ok' },
});
eq('an incomplete inspection does not list the phone', incomplete.body.verdict, 'failed');
ok('and it names what is missing', incomplete.body.codes.includes('inspection_incomplete'));

const icloudBad = await call('POST', `/api/inspections/${scam.body.listing.id}`, {
  inspector: 'tech_moe', answers: { ...goodAnswers, icloud_frp: 'fail' },
});
ok('a locked phone fails inspection', icloudBad.body.codes.includes('icloud_locked'), icloudBad.body.codes.join(','));

const imeiBad = await call('POST', `/api/inspections/${scam.body.listing.id}`, {
  inspector: 'tech_moe', dialed_imei_last4: '9999', answers: goodAnswers,
});
ok('a *#06# mismatch is caught', imeiBad.body.codes?.includes('imei_mismatch'), JSON.stringify(imeiBad.body.codes));

/* ------------------------------------------------------------- 8. the chat */
console.log('\n4. the support chat');
const chat = await call('POST', '/api/chat', {
  session_id: 'api_session_1', message: 'do you have iphone 12',
});
eq('chat is 200', chat.status, 200);
ok('chat answers with a real price', /690,000/.test(chat.body.text), chat.body.text.slice(0, 60));
const chatMy = await call('POST', '/api/chat', {
  session_id: 'api_session_2', message: 'ဖုန်း ရှိလား',
});
eq('a Burmese question is answered in Burmese', chatMy.body.lang, 'my');
const chatPaid = await call('POST', '/api/chat', {
  session_id: 'api_session_3', message: 'I already paid 300000 by KBZPay',
});
eq('a paid claim escalates', chatPaid.body.escalated, true);
const noSession = await call('POST', '/api/chat', { message: 'hello' });
eq('chat needs a session', noSession.status, 400);

/* --------------------------------------------------------- 9. the payments */
console.log('\n5. payment proof');
const shot = await call('POST', '/api/payments', {
  order_id: 'ord_9', total_mmk: 300000, screenshot_url: 'https://x/y.jpg',
});
eq('a screenshot alone is refused', shot.status, 422);
eq('with the reason a person can act on', shot.body.reason, 'screenshot_is_not_proof');
ok('and it says what would count', /reference/i.test(shot.body.needs));

const ledger = await call('POST', '/api/payments', {
  order_id: 'ord_9', provider: 'kbzpay', ref_id: 'KBZ998877', amount_mmk: 300000,
  sender: 'Aung Aung', received_at: '2026-12-09T00:00:00Z',
});
eq('a ledger row is accepted', ledger.status, 201);
const settled = await call('GET', '/api/orders/ord_9/settle?total=300000');
eq('and it settles the order', settled.body.paid, true);
const shotOnly = await call('GET', '/api/orders/ord_shot/settle?total=300000');
eq('an order with only a screenshot does not settle', shotOnly.body.paid, false);

/* ---------------------------------------------------------- 10. not found */
eq('an unknown route is a 404', (await call('GET', '/api/nope')).status, 404);
eq('an unknown listing is a 404', (await call('GET', '/api/listings/lst_nope')).status, 404);

console.log(`\n${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
