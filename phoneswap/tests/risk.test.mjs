// Property tests for the risk engine. Plain node, no runner: `node tests/risk.test.mjs`.
//
// These assert the properties that must hold for EVERY input, not example
// outputs, because the engine is the one part of the product that spends real
// money's worth of trust.

import { assess, bandOf, imeiValid, guideFor, guideWarning, hardStopOf, BANDS } from '../site/lib/risk.mjs';

let pass = 0;
const fails = [];
const ok = (name, cond, detail = '') => {
  if (cond) pass++;
  else {
    fails.push(name);
    console.log(`  FAIL  ${name}${detail ? '  ' + detail : ''}`);
  }
};
const eq = (name, a, b) => ok(name, a === b, `got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);

console.log('risk engine');

// --- the shape of a result is always the same -------------------------------
const inputs = [
  {}, { price: 0 }, { price: 500000 }, { price: 'abc' }, { price: -1 }, { price: NaN },
  { price: Infinity }, { price: 1e308 }, { description: null }, { description: 12345 },
  { imei: null }, { imei: 'x'.repeat(500) }, { price: 300000, guideMedian: 0 },
  { accountAgeDays: undefined }, { meetupOk: null }, { photosOriginal: 'yes' },
];
let shapeOk = true;
for (const inp of inputs) {
  const r = assess(inp, {});
  if (typeof r.score !== 'number' || r.score < 0 || r.score > 100) shapeOk = false;
  if (!Array.isArray(r.signals)) shapeOk = false;
  if (!BANDS.includes(r.band)) shapeOk = false;
}
ok('every input yields a 0-100 score, signals array and a known band', shapeOk);

// --- the score is the sum of the reasons, capped at 100 ---------------------
for (const inp of inputs) {
  const r = assess(inp, {});
  const sum = r.signals.reduce((n, s) => n + s.weight, 0);
  eq(`score equals its own reasons (${JSON.stringify(inp).slice(0, 32)}...)`,
     r.score, Math.min(100, sum));
}

// --- signals never appear without a reason a human can read -----------------
ok('every signal carries a label and a detail', inputs.every((inp) =>
  assess(inp, {}).signals.every((s) => s.label && s.detail && s.id && s.weight > 0)));

// --- bands ------------------------------------------------------------------
eq('score 0 is the lowest band', bandOf(0).id, 'low');
eq('score 24 is still low', bandOf(24).id, 'low');
eq('score 25 is caution', bandOf(25).id, 'caution');
eq('score 74 is high', bandOf(74).id, 'high');
eq('score 75 is a hard stop band', bandOf(75).id, 'blocked');
eq('score 100 is still a known band', bandOf(100).id, 'blocked');
eq('score 101 does not crash', bandOf(101).id, 'blocked');

// --- Luhn -------------------------------------------------------------------
ok('a real IMEI passes', imeiValid('356938035643809'));
ok('the sample IMEI in the UI passes', imeiValid('353918052211378'));
ok('a real IMEI with spaces still passes', imeiValid('356 938 035 643 809'));
ok('14 digits fail', !imeiValid('35693803564380'));
ok('16 digits fail', !imeiValid('3569380356438091'));
ok('a one-digit-off IMEI fails', !imeiValid('356938035643808'));
ok('letters fail', !imeiValid('abcdefghijklmno'));
ok('empty fails', !imeiValid(''));
ok('null fails', !imeiValid(null));

// brute force: no valid 15-digit string may fail, no invalid one may pass
let luhnBad = 0;
for (let i = 0; i < 20000; i++) {
  const base = String(Math.floor(Math.random() * 1e14)).padStart(14, '0');
  // compute the correct check digit for this body
  const body = base.slice(0, 14);
  let sum = 0, dbl = true;
  for (let j = body.length - 1; j >= 0; j--) {
    let d = body.charCodeAt(j) - 48;
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d; dbl = !dbl;
  }
  const check = (10 - (sum % 10)) % 10;
  const good = body + check;
  const bad = body + ((check + 1) % 10);
  if (!imeiValid(good)) luhnBad++;
  if (imeiValid(bad)) luhnBad++;
}
eq('20,000 constructed IMEIs: every valid passes, every invalid fails', luhnBad, 0);

// --- guides -----------------------------------------------------------------
eq('iPhone 12 has a guide', guideFor('iPhone 12'), 720000);
eq('case and spacing do not matter', guideFor('  IPHONE   12 '), 720000);
eq('a longer model name still resolves', guideFor('Apple iPhone 12 Pro Max 256GB'), 720000);
eq('an unknown model has no guide', guideFor('Nokia 3310'), 0);
eq('empty model has no guide', guideFor(''), 0);
ok('a missing guide is reported, not silently passed',
   !!guideWarning(300000, 0));
ok('a known guide produces no warning', guideWarning(300000, 720000) === null);

// --- hard stops -------------------------------------------------------------
eq('no signals is no hard stop', hardStopOf([]), null);
eq('a price signal is not a hard stop', hardStopOf([{ id: 'price_low' }]), null);
eq('an advance signal is', hardStopOf([{ id: 'advance' }]).id, 'advance');
eq('a blocked number is', hardStopOf([{ id: 'blocked_phone' }]).id, 'blocked_phone');
ok('the refusal text names the real reason',
   /reported/i.test(hardStopOf([{ id: 'blocked_phone' }]).reason));

// --- the scams that matter --------------------------------------------------
const guide = 720000;
const scam = (description, extra = {}) =>
  assess({ price: guide, guideMedian: guide, imei: '356938035643809',
           accountAgeDays: 400, meetupOk: true, photosOriginal: true, description, ...extra }, {});

const mustFlag = [
  'deposit first', 'pay first', 'advance payment', 'kbzpay first',
  'pay deposit by kpay before we meet', 'transfer first and I ship',
  'payment upfront please', 'send money first',
];
const missed = mustFlag.filter((t) => !scam(t).signals.some((s) => s.id === 'advance'));
ok('every advance-payment phrasing is caught', missed.length === 0, missed.join(', '));

const mustNotFlag = [
  'Meet at Yadanar Mall, inspection welcome.',
  'You can pay at the counter after inspection.',
  'Pay when you are happy with the phone, at the meeting.',
  'Come and test it first.',
  'I upgraded, so I am selling this one.',
  'Battery 89%, small scratch on the back.',
];
const falsePositives = mustNotFlag.filter((t) => scam(t).signals.some((s) => s.id === 'advance'));
ok('honest phrasings are not accused of asking for money first', falsePositives.length === 0,
   falsePositives.join(' | '));

ok('a courier-only seller is flagged for refusing inspection',
   scam('courier only, cannot meet').signals.some((s) => s.id === 'no_meet'));

// --- severity ordering ------------------------------------------------------
const low = scam('Meet at the mall, pay after you check it.');
const bad = scam('URGENT today only, deposit first, cannot meet, courier only');
ok('an obvious scam scores far above an honest listing', bad.score - low.score > 40,
   `${low.score} vs ${bad.score}`);
// Text alone tops out around 57 (30 advance + 22 no_meet + 5 pressure). The
// "Do not proceed" band is reached by combining text with the signals only the
// server can see — a reported number, a fake IMEI, a giveaway price.
ok('advance + no meeting is already high risk', bad.score >= 50 && bad.band.id === 'high',
   `${bad.score} ${bad.band.id}`);
const worst = assess({
  price: 100000, guideMedian: 720000, imei: '123456', description: 'advance payment, cannot meet',
  accountAgeDays: 0, meetupOk: false, photosOriginal: false, phone: '09999',
}, { blockedPhones: ['09999'] });
ok('a scammer already reported and re-listing is a hard stop',
   worst.score >= 75 && worst.band.id === 'blocked', `${worst.score} ${worst.band.id}`);

// --- repeat offenders -------------------------------------------------------
const offender = assess(
  { price: 600000, guideMedian: 640000, imei: '', description: 'meet at the mall', phone: '09123' },
  { blockedPhones: ['09123'] },
);
ok('a reported number is blocked even with a clean listing',
   offender.signals.some((s) => s.id === 'blocked_phone'));

console.log(`\n${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
