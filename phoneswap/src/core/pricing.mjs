// Price benchmarking: median for (model, storage, grade), and trade-in ranges.
//
// The gate needs a median to decide a hold. The assistant needs a range with its
// assumptions attached. Both come from here so they can never disagree — a hold
// justified by one number while the assistant quotes another would destroy trust
// in both.

import {
  MEDIANS,
  GRADE_FACTOR,
  STORAGE_FACTOR,
  findModel,
  normalizeGrade,
  normalizeStorage,
} from '../data/medians.mjs';

/**
 * @typedef {{ median:number, model:string, storage:string, grade:string,
 *   assumptions:string[], low:number, high:number, known:boolean }} Benchmark
 */

/**
 * Resolve a benchmark. Never throws, never invents: an unknown model returns
 * `known: false` and the caller must say so instead of guessing.
 *
 * @param {{ model:unknown, storage?:unknown, grade?:unknown }} input
 * @returns {Benchmark}
 */
export function benchmark({ model, storage, grade }) {
  const entry = findModel(String(model || ''));
  const g = normalizeGrade(grade);
  const baseStorage = entry?.base ?? '128GB';
  const s = normalizeStorage(storage) || baseStorage;

  if (!entry) {
    return {
      median: 0,
      model: String(model || ''),
      storage: s,
      grade: g,
      low: 0,
      high: 0,
      known: false,
      assumptions: [
        'No median for this model. Price was not checked, and no range is offered.',
      ],
    };
  }

  const storageFactor = STORAGE_FACTOR[s] ?? 1;
  const gradeFactor = GRADE_FACTOR[g] ?? 1;
  const median = Math.round(entry.median * storageFactor * gradeFactor);

  return {
    median,
    model: entry.key,
    storage: s,
    grade: g,
    // The range is what a human negotiates inside. It is deliberately wide
    // enough that an honest seller at the low end is not accused of anything.
    low: Math.round(median * 0.85),
    high: Math.round(median * 1.12),
    known: true,
    assumptions: [
      `Grade ${g} and ${s} applied to a ${entry.key} base median of ${entry.median.toLocaleString('en-US')} kyat.`,
      'Mandalay used market, seller asking prices, not sold prices.',
      'Battery health above 85% assumed. Below that, subtract 60,000 to 120,000 kyat.',
      'A missing box or receipt subtracts roughly 5%.',
    ],
  };
}

/**
 * Trade-in estimate: what the shop would pay, not what a buyer would.
 * Always a range, always with assumptions, never a single confident number.
 *
 * @param {{ model:unknown, storage?:unknown, grade?:unknown }} input
 * @returns {{ ok:boolean, low:number, high:number, basis:string, assumptions:string[] }}
 */
export function estimateTradeIn(input) {
  const b = benchmark(input);
  if (!b.known) {
    return {
      ok: false,
      low: 0,
      high: 0,
      basis: 'No benchmark for this model.',
      assumptions: b.assumptions,
    };
  }
  // A shop buys to resell. The spread has to cover a refurb and a warranty,
  // which is why trade-in sits well under the retail median.
  const factor = b.grade === 'A' ? 0.72 : b.grade === 'B' ? 0.6 : 0.44;
  const low = Math.round((b.median * factor * 0.94) / 1000) * 1000;
  const high = Math.round((b.median * factor * 1.06) / 1000) * 1000;
  return {
    ok: true,
    low,
    high,
    basis: `${b.model}, ${b.storage}, grade ${b.grade}`,
    assumptions: [
      ...b.assumptions,
      'Trade-in is what the shop pays, not what a buyer pays. Expect 40-45% below retail.',
      'A final offer requires holding the phone.',
    ],
  };
}

/** The whole table, for a model browse or a test. */
export const medianTable = () =>
  Object.entries(MEDIANS).map(([model, v]) => ({
    model,
    base: v.base,
    median: v.median,
  }));
