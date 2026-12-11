// Fixtures. The same data seeds the local database and drives the tests, so a
// test that passes against a fixture is a test that reflects the dev server.
//
// IMEI values here are synthetic but Luhn-valid, because the duplicate rule and
// the inspection form both depend on a well-formed number. They are not real
// handsets.

import { MEDIANS } from './medians.mjs';
import { TOWNSHIPS } from './townships.mjs';

/** @param {string} s */
const h = (s) => {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b + c, 0x85ebca6b) >>> 0;
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
};

export const sellers = [
  { id: 'sel_aung', display_name: 'Aung Aung', phone_hash: h('09770000001'), trust_level: 2 },
  { id: 'sel_moe', display_name: 'Moe Moe', phone_hash: h('09770000002'), trust_level: 1 },
  { id: 'sel_kyaw', display_name: 'Kyaw Kyaw', phone_hash: h('09770000003'), trust_level: 0 },
  { id: 'sel_su', display_name: 'Su Su', phone_hash: h('09770000004'), trust_level: 3 },
];

/** @typedef {{id:string, seller_id:string, model:string, storage:string, grade:'A'|'B'|'C', price_mmk:number, imei_last4:string, imei_hash:string, township:string, description:string, status:string, rule_codes:string[]}} SeedListing */

/** @type {SeedListing[]} */
export const phones = [
  {
    id: 'lst_iphone12_a',
    seller_id: 'sel_aung',
    model: 'iPhone 12',
    storage: '64GB',
    grade: 'B',
    price_mmk: 690000,
    imei_last4: '3809',
    imei_hash: h('356938035643809'),
    township: 'Chan Aye Thar San',
    description:
      'Used 14 months, battery 88%, small scratch on the back. Meet at Diamond Plaza, inspection welcome.',
    status: 'listed',
    rule_codes: [],
  },
  {
    id: 'lst_s21_a',
    seller_id: 'sel_su',
    model: 'Samsung Galaxy S21',
    storage: '128GB',
    grade: 'A',
    price_mmk: 505000,
    imei_last4: '7518',
    imei_hash: h('490154203237518'),
    township: 'Maha Aung Myay',
    description: 'Upgraded, so selling. Screen perfect, box and receipt. Meet at Yadanar Mall.',
    status: 'listed',
    rule_codes: [],
  },
  {
    id: 'lst_redmi11_a',
    seller_id: 'sel_moe',
    model: 'Redmi Note 11',
    storage: '64GB',
    grade: 'C',
    price_mmk: 250000,
    imei_last4: '1378',
    imei_hash: h('353918052211378'),
    township: 'Pyigyitagon',
    description: 'Works fine, dent on the corner. Come and test it first.',
    status: 'listed',
    rule_codes: [],
  },
  // --- held: price far below median -----------------------------------------
  {
    id: 'lst_iphone13_cheap',
    seller_id: 'sel_kyaw',
    model: 'iPhone 13',
    storage: '128GB',
    grade: 'B',
    price_mmk: 300000, // 900,000 * 0.82 = 738,000 median; 300k is 41%
    imei_last4: '1111',
    imei_hash: h('351234567890117'),
    township: 'Amarapura',
    description: 'Need money fast, today only. Meet anywhere.',
    status: 'held',
    rule_codes: ['price_under_median'],
  },
  // --- held: duplicate IMEI of lst_iphone12_a -------------------------------
  {
    id: 'lst_iphone12_dupe',
    seller_id: 'sel_kyaw',
    model: 'iPhone 12',
    storage: '64GB',
    grade: 'B',
    price_mmk: 700000,
    imei_last4: '3809',
    imei_hash: h('356938035643809'), // same handset as lst_iphone12_a
    township: 'Chan Aye Thar San',
    description: 'Same phone, different seller. Meet at Diamond Plaza.',
    status: 'held',
    rule_codes: ['duplicate_imei'],
  },
  // --- held: deposit first + off-platform contact ---------------------------
  {
    id: 'lst_deposit_scam',
    seller_id: 'sel_kyaw',
    model: 'iPhone 14',
    storage: '128GB',
    grade: 'A',
    price_mmk: 1100000,
    imei_last4: '', // no IMEI at all
    imei_hash: '',
    township: 'Mandalay',
    description:
      'Deposit first by KBZPay and I will ship tomorrow. Call 09 771 234 567 or t.me/phoneguy.',
    status: 'held',
    rule_codes: ['challenge_missing', 'deposit_first_phrasing', 'offplatform_contact'],
  },
];

export const deliveryFees = TOWNSHIPS.map((t) => ({
  name: t.name,
  mm: t.mm,
  fee: t.fee,
  days: t.days,
}));

/**
 * Fraud fixtures. Each is a listing-shaped object plus the rule codes the gate
 * must produce. `tests/rules.test.mjs` runs every one and fails if the gate and
 * the fixture disagree in either direction — a missed hold is a scam that ships,
 * a spurious hold is an honest seller blocked.
 */
export const fraudFixtures = [
  {
    id: 'fx_clean',
    input: {
      model: 'iPhone 12', storage: '64GB', grade: 'B', price: 690000,
      imei: '356938035643809', description: 'Meet at Diamond Plaza, inspection welcome.',
      challenge: { code: 'A1B2C3', expiresAt: '2099-01-01T00:00:00Z' },
      knownImeiHashes: [],
    },
    expected_hits: [],
  },
  {
    id: 'fx_price_low',
    input: {
      model: 'iPhone 13', storage: '128GB', grade: 'B', price: 300000,
      imei: '351234567890117', description: 'Need money fast.',
      challenge: { code: 'A1B2C3', expiresAt: '2099-01-01T00:00:00Z' },
    },
    expected_hits: [{ code: 'price_under_median', action: 'hold', evidence: { ratio: 0.406 } }],
  },
  {
    id: 'fx_duplicate_imei',
    input: {
      model: 'iPhone 12', storage: '64GB', grade: 'B', price: 700000,
      imei: '356938035643809', description: 'Meet at the mall.',
      challenge: { code: 'A1B2C3', expiresAt: '2099-01-01T00:00:00Z' },
      knownImeiHashes: ['356938035643809'],
    },
    expected_hits: [{ code: 'duplicate_imei', action: 'hold' }],
  },
  {
    id: 'fx_challenge_missing',
    input: {
      model: 'iPhone 12', storage: '128GB', grade: 'A', price: 720000,
      imei: '', description: 'Meet at the mall.',
      challenge: null,
    },
    expected_hits: [{ code: 'challenge_missing', action: 'hold' }],
  },
  {
    id: 'fx_challenge_expired',
    input: {
      model: 'iPhone 12', storage: '128GB', grade: 'A', price: 720000,
      imei: '356938035643809', description: 'Meet at the mall.',
      challenge: { code: 'OLD123', expiresAt: '2026-01-01T00:00:00Z' },
      now: Date.parse('2026-12-09T00:00:00Z'),
    },
    expected_hits: [{ code: 'challenge_expired', action: 'hold' }],
  },
  {
    id: 'fx_offplatform',
    input: {
      model: 'iPhone 12', storage: '64GB', grade: 'B', price: 690000,
      imei: '356938035643809',
      description: 'Great phone. Call 09 771 234 567 or t.me/phoneguy to arrange.',
      challenge: { code: 'A1B2C3', expiresAt: '2099-01-01T00:00:00Z' },
    },
    expected_hits: [{ code: 'offplatform_contact', action: 'strip' }],
  },
  {
    id: 'fx_deposit',
    input: {
      model: 'iPhone 14', storage: '128GB', grade: 'A', price: 1100000,
      imei: '351234567890117',
      description: 'Deposit first by KBZPay, then I ship.',
      challenge: { code: 'A1B2C3', expiresAt: '2099-01-01T00:00:00Z' },
    },
    expected_hits: [{ code: 'deposit_first_phrasing', action: 'strip' }],
  },
  {
    id: 'fx_payment_screenshot',
    input: {
      model: 'iPhone 12', storage: '64GB', grade: 'B', price: 690000,
      imei: '356938035643809', description: 'Meet at the mall.',
      challenge: { code: 'A1B2C3', expiresAt: '2099-01-01T00:00:00Z' },
      paymentProof: { screenshotOnly: true },
    },
    expected_hits: [{ code: 'payment_screenshot_only', action: 'flag' }],
  },
  {
    id: 'fx_icloud',
    input: {
      model: 'iPhone 13', storage: '128GB', grade: 'A', price: 740000,
      imei: '351234567890117', description: 'Clean phone, meet at the mall.',
      challenge: { code: 'A1B2C3', expiresAt: '2099-01-01T00:00:00Z' },
      inspection: { icloud_locked: true },
    },
    expected_hits: [{ code: 'activation_lock_claimed', action: 'hold' }],
  },
];

/** Median for a fixture input, resolved the way the gate resolves it. */
/**
 * @param {string} model
 * @param {string} storage
 * @param {string} grade
 * @param {{ factorStorage:(s:string)=>number, factorGrade:(g:string)=>number }} factors
 */
export function medianFor(model, storage, grade, factors) {
  const entry = Object.entries(MEDIANS).find(([k]) => String(model).toLowerCase().includes(k));
  if (!entry) return null;
  const [, data] = entry;
  return Math.round(
    data.median * factors.factorStorage(storage || data.base) * factors.factorGrade(grade),
  );
}
