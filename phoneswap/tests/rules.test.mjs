// The fraud gate: every fixture, both directions.
//
// A missed hold is a scam that ships. A spurious hold is an honest seller
// blocked. Both of those are failures, so each fixture asserts the exact set of
// codes, not just that a hold happened.
import { gate, RULES, PRICE_FLOOR_RATIO, isDepositFirst, containsPhoneNumber,
  containsMessagingHandle, stripContactDetails } from '../src/core/rules.mjs';
import { fraudFixtures } from '../src/data/seed.mjs';

let pass = 0;
const fails = [];
const ok = (n, c, d = '') => {
  if (c) pass++;
  else { fails.push(n); console.log(`  FAIL  ${n}  ${d}`); }
};
const eq = (n, a, b) => ok(n, a === b, `got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

console.log('fraud gate');

/* ------------------------------------------------------- fixtures, both ways */
for (const f of fraudFixtures) {
  const result = gate(f.input);
  const got = result.hits.map((h) => h.code).sort().join(',');
  const want = f.expected_hits.map((h) => h.code).sort().join(',');
  eq(`${f.id}: exact rule codes`, got, want);
  // the action must match what the rule is supposed to do
  for (const expected of f.expected_hits) {
    const hit = result.hits.find((h) => h.code === expected.code);
    ok(`${f.id}: ${expected.code} is a ${expected.action}`, hit?.action === expected.action,
      `got ${hit?.action}`);
  }
  // every hit carries evidence and a readable reason
  ok(`${f.id}: every hit has a label and detail`,
    result.hits.every((h) => h.label && h.detail));
  // verdict follows from the actions
  const shouldHold = f.expected_hits.some((h) => h.action === 'hold');
  eq(`${f.id}: verdict`, result.verdict, shouldHold ? 'hold' : f.expected_hits.length ? 'flag' : 'allow');
}

/* --------------------------------------------------------- duplicate IMEI */
console.log('\nduplicate imei_hash');
const base = {
  model: 'iPhone 12', storage: '64GB', grade: 'B', price: 690000,
  description: 'Meet at the mall.', imei: '356938035643809',
  challenge: { code: 'A1B2C3', expiresAt: '2099-01-01T00:00:00Z' },
};
ok('a known hash holds the listing',
  gate({ ...base, knownImeiHashes: ['356938035643809'] }).hits.some((h) => h.code === RULES.DUPLICATE_IMEI));
ok('an unrelated hash does not',
  !gate({ ...base, knownImeiHashes: ['999888777666555'] }).hits.some((h) => h.code === RULES.DUPLICATE_IMEI));
ok('no known hashes at all does not hold', !gate({ ...base }).hits.some((h) => h.code === RULES.DUPLICATE_IMEI));
ok('an empty hash is not a duplicate',
  !gate({ ...base, imei: '', knownImeiHashes: [''] }).hits.some((h) => h.code === RULES.DUPLICATE_IMEI));
ok('the same hash across two sellers still holds',
  gate({ ...base, knownImeiHashes: ['356938035643809', 'q'] }).hits.some((h) => h.code === RULES.DUPLICATE_IMEI));

/* --------------------------------------------------- price under 70% hold */
console.log('\nprice floor');
// iPhone 13 128GB grade B median = 900,000 * 1.12 * 0.82 = 826,560
const iphone13 = { ...base, model: 'iPhone 13', storage: '128GB', imei: '351234567890117' };
const near = gate({ ...iphone13, price: 800000 });
ok('just under the median is allowed', !near.hits.some((h) => h.code === RULES.PRICE_UNDER_MEDIAN));
const exactly70 = gate({ ...iphone13, price: Math.round(826560 * PRICE_FLOOR_RATIO) });
ok('exactly 70% is allowed (the floor is exclusive)',
  !exactly70.hits.some((h) => h.code === RULES.PRICE_UNDER_MEDIAN), `${Math.round(826560 * 0.7)}`);
const under70 = gate({ ...iphone13, price: Math.round(826560 * 0.69) });
ok('69% is held', under70.hits.some((h) => h.code === RULES.PRICE_UNDER_MEDIAN));
const hit = under70.hits.find((h) => h.code === RULES.PRICE_UNDER_MEDIAN);
ok('the evidence carries price, median and ratio',
  hit.evidence.price === Math.round(826560 * 0.69) && hit.evidence.median === 826560 && typeof hit.evidence.ratio === 'number');
ok('an unknown model is never price-held', !gate({ ...base, model: 'Nokia 3310', price: 10000 })
  .hits.some((h) => h.code === RULES.PRICE_UNDER_MEDIAN));
ok('a zero price does not overflow into a hold', !gate({ ...base, price: 0 })
  .hits.some((h) => h.code === RULES.PRICE_UNDER_MEDIAN));

/* ------------------------------------------------ off-platform contact */
console.log('\noff-platform contact');
const phones = ['09 771 234 567', '+959771234567', '09771234567', '၀၉၇၇၁၂၃၄၅၆၇', 'call 09-771-234-567'];
for (const p of phones) ok(`phone detected: ${p}`, containsPhoneNumber(p));
ok('a price is not a phone', !containsPhoneNumber('Price is 300000 kyat'));
ok('a date is not a phone', !containsPhoneNumber('Meet on 9 January 2026'));
for (const h of ['t.me/myshop', 'telegram @phoneman', 'viber 0977123', 'wa.me/959771234567'])
  ok(`handle detected: ${h}`, containsMessagingHandle(h));
ok('a model name is not a handle', !containsMessagingHandle('iPhone 12 Pro Max'));

const strip = stripContactDetails('Nice phone. Call 09 771 234 567 or t.me/shop. Email a@b.com');
ok('phone removed from text', !containsPhoneNumber(strip.text), strip.text);
ok('handle removed from text', !containsMessagingHandle(strip.text), strip.text);
ok('email removed from text', !/@/.test(strip.text), strip.text);
ok('the removals are reported', strip.removed.length >= 2, strip.removed.join(','));

/* -------------------------------------------------------- deposit phrasings */
console.log('\ndeposit-first');
const deposit = ['deposit first', 'pay before we meet', 'kbz pay first', 'advance payment',
  'booking fee', 'half payment', 'အပ်ငွေ လိုတယ်', 'ငွေကြိုလွှဲပါ'];
for (const t of deposit) ok(`deposit: ${t}`, isDepositFirst(t));
const honest = ['pay at the meeting after you check', 'no deposit needed', 'pay at the counter',
  'meet at the mall and inspect first', 'deposit not required'];
for (const t of honest) ok(`honest: ${t}`, !isDepositFirst(t));

/* ------------------------------------------------------ challenge codes */
console.log('\nchallenge');
ok('missing challenge holds', gate({ ...base, challenge: null }).hits.some((h) => h.code === RULES.CHALLENGE_MISSING));
ok('empty code holds', gate({ ...base, challenge: { code: '  ', expiresAt: '2099-01-01T00:00:00Z' } })
  .hits.some((h) => h.code === RULES.CHALLENGE_MISSING));
ok('expired holds', gate({ ...base, challenge: { code: 'X', expiresAt: '2020-01-01T00:00:00Z' } })
  .hits.some((h) => h.code === RULES.CHALLENGE_EXPIRED));
ok('a future date passes', !gate({ ...base, challenge: { code: 'X', expiresAt: '2099-01-01T00:00:00Z' } })
  .hits.some((h) => h.code.startsWith('challenge')));

/* -------------------------------------------------------- screenshot proof */
console.log('\npayment proof');
ok('a screenshot alone is flagged',
  gate({ ...base, paymentProof: { screenshotOnly: true } }).hits.some((h) => h.code === RULES.PAYMENT_SCREENSHOT_ONLY));
ok('a ledger row is not flagged', !gate({ ...base, paymentProof: { screenshotOnly: false } })
  .hits.some((h) => h.code === RULES.PAYMENT_SCREENSHOT_ONLY));

/* ------------------------------------------------------------- activation */
ok('an activation lock holds', gate({ ...base, inspection: { icloud_locked: true } })
  .hits.some((h) => h.code === RULES.ACTIVATION_LOCK));

/* --------------------------------------------------------------- robustness */
console.log('\nrobustness');
const junk = [null, undefined, {}, { price: NaN }, { price: -1 }, { price: 1e308 },
  { model: null, price: 'abc' }, { description: null }];
let threw = 0;
for (const j of junk) {
  try { gate(/** @type {any} */ (j)); } catch { threw++; }
}
eq('the gate never throws on junk', threw, 0);

console.log(`\n${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
