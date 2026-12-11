// Price benchmarks in kyat, Mandalay, used market.
//
// Three dimensions, because a median that ignores storage and condition is
// wrong often enough to be harmful: a 256GB S21 in grade A is worth nearly
// twice a 128GB grade C one, and holding the cheapest of those for being "under
// 70% of median" would be flagging an honest seller.
//
// These are starting estimates, not an appraisal. `assumptions` travels with
// every lookup so the number can be shown with its own caveat attached.
//
// Source: seller asking prices observed in Mandalay township groups and phone
// shops, rounded to a broad band. Deliberately wide. A better median is a data
// problem, not a code problem.

/** @typedef {'A'|'B'|'C'} Grade  A = like new, B = good, C = fair */

/** Grade multipliers, applied to the grade-A median. */
export const GRADE_FACTOR = /** @type {Record<Grade, number>} */ ({
  A: 1,
  B: 0.82,
  C: 0.62,
});

/** Storage multipliers, applied before grade. Base is the smallest listed storage. */
export const STORAGE_FACTOR = /** @type {Record<string, number>} */ ({
  '64GB': 1,
  '128GB': 1.12,
  '256GB': 1.28,
  '512GB': 1.45,
  '1TB': 1.6,
});

/**
 * Median asking price in kyat for a grade-A handset at its base storage.
 * Keyed by lowercase model, exactly as a seller would type it.
 * @type {Record<string, {median:number, base:string, aliases?:string[]}>}
 */
export const MEDIANS = {
  'iphone 15': { median: 1450000, base: '128GB' },
  'iphone 14': { median: 1150000, base: '128GB' },
  'iphone 13': { median: 900000, base: '128GB', aliases: ['iphone13'] },
  'iphone 12': { median: 720000, base: '64GB' },
  'iphone 11': { median: 520000, base: '64GB' },
  'iphone xr': { median: 340000, base: '64GB' },
  'iphone se': { median: 300000, base: '64GB', aliases: ['iphone se 2020'] },
  'iphone 8': { median: 220000, base: '64GB' },
  'galaxy s23': { median: 950000, base: '128GB' },
  'galaxy s22': { median: 720000, base: '128GB' },
  'galaxy s21': { median: 520000, base: '128GB' },
  'galaxy s20': { median: 380000, base: '128GB' },
  'galaxy a54': { median: 620000, base: '128GB' },
  'galaxy a34': { median: 480000, base: '128GB' },
  'galaxy a14': { median: 300000, base: '64GB' },
  'galaxy a13': { median: 240000, base: '64GB' },
  'galaxy note 20': { median: 500000, base: '256GB' },
  'redmi note 12': { median: 330000, base: '128GB' },
  'redmi note 11': { median: 295000, base: '64GB' },
  'redmi note 10': { median: 240000, base: '64GB' },
  'redmi 12': { median: 280000, base: '128GB' },
  'redmi 10': { median: 200000, base: '64GB' },
  'poco x5': { median: 380000, base: '128GB' },
  'poco m5': { median: 260000, base: '64GB' },
  'oppo a78': { median: 340000, base: '128GB' },
  'oppo a58': { median: 280000, base: '128GB' },
  'oppo reno 8': { median: 480000, base: '128GB' },
  'vivo y36': { median: 330000, base: '128GB' },
  'vivo y27': { median: 250000, base: '128GB' },
  'realme c55': { median: 280000, base: '128GB' },
  'huawei nova 11': { median: 420000, base: '128GB' },
  'infinix hot 30': { median: 210000, base: '128GB' },
  'tecno spark 10': { median: 190000, base: '128GB' },
};

const KEYS = Object.keys(MEDIANS).sort((a, b) => b.length - a.length);

/**
 * Resolve a model string to a median entry. Longest key wins, so "galaxy s20"
 * cannot be shadowed by a shorter key that happens to appear inside it.
 * @param {string} model
 */
export function findModel(model) {
  const m = String(model || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  if (!m) return null;
  for (const key of KEYS) {
    const entry = MEDIANS[key];
    if (!entry) continue;
    if (m.includes(key)) return { key, ...entry };
    if (entry.aliases?.some((a) => m.includes(a))) return { key, ...entry };
  }
  return null;
}

/** Normalise a grade someone typed into A, B or C. Defaults to B, the honest guess. */
/** @param {unknown} input */
export function normalizeGrade(input) {
  const g = String(input || '').toUpperCase();
  if (g === 'A' || g === 'B' || g === 'C') return /** @type {Grade} */ (g);
  if (/^LIKE NEW|MINT|PERFECT/.test(g)) return 'A';
  if (/^FAIR|POOR|DENT|SCRATCH/.test(g)) return 'C';
  return 'B';
}

/** Normalise "128" or "128 gb" or "128GB" to "128GB". Unknown stays unknown. */
/** @param {unknown} input */
export function normalizeStorage(input) {
  const m = String(input || '')
    .toUpperCase()
    .replace(/\s+/g, '');
  const hit = m.match(/^(\d+)(GB|TB)$/);
  if (!hit) return '';
  const size = `${hit[1]}${hit[2]}`;
  return size in STORAGE_FACTOR ? size : '';
}
