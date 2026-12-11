// Listing intake: the path from a seller's draft to a published listing.
//
// The order here is the whole design:
//
//   1. validate the shape           (cheap, rejects junk)
//   2. normalise and strip contact  (the buyer must never see a phone number)
//   3. resolve the median           (server-side only)
//   4. run the gate                 (deterministic, auditable)
//   5. decide the next state        (held or inspection, never listed)
//   6. write, with an idempotency key
//
// A listing never goes from intake straight to `listed`. It goes to `held` if a
// rule fires, and to `inspection` otherwise, because nothing is sellable until a
// person has run the eight checks. That is the difference between a marketplace
// with a fraud score and a marketplace that claims to have checked something.

import { AppError, invalid } from '../core/errors.mjs';
import { gate, stripContactDetails } from '../core/rules.mjs';
import { benchmark } from '../core/pricing.mjs';
import { canTransition, whyNot } from '../core/states.mjs';
import { normalize, myanmarDigitsToAscii } from '../support/normalize.mjs';
import { hashValue } from '../store/index.mjs';

export const MIN_PRICE = 10_000;
export const MAX_PRICE = 500_000_000;
export const MAX_MODEL = 120;
export const MAX_DESCRIPTION = 4_000;

/**
 * @typedef {{
 *   model:string, storage:string, grade:string, price:number, township:string,
 *   description:string, cleanDescription?:string, imei:string,
 *   challenge:null|{code:string, expiresAt:string},
 * }} Intake
 */

/**
 * Validate and clean an intake payload. Throws AppError on anything unusable.
 * Contact details are removed here, not later: by the time a row is written the
 * number is already gone.
 *
 * @param {unknown} raw
 * @returns {{ intake: Intake, stripped: string[] }}
 */
export function parseIntake(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw invalid('body', 'Body must be an object.');
  const b = /** @type {Record<string, unknown>} */ (raw);

  const model = normalize(b.model).slice(0, MAX_MODEL).trim();
  if (!model) throw invalid('model', 'A model name is required.');

  // A price typed on a Myanmar keypad arrives as ၃၀၀၀၀၀, which Number() reads
  // as NaN and the route would reject for the wrong reason.
  const priceRaw = myanmarDigitsToAscii(String(b.price ?? '')).replace(/[,\s]/g, '');
  const price = Number(priceRaw);
  if (!Number.isFinite(price)) throw invalid('price', 'Price must be a number.');
  if (price < MIN_PRICE) throw invalid('price', `Price must be at least ${MIN_PRICE} kyat.`);
  if (price > MAX_PRICE) throw invalid('price', 'That price is not credible for a handset.');

  // Keep the description as written, and strip contact details separately.
  // Stripping first hid the very thing the off-platform rule exists to detect:
  // by the time the gate read the description the phone number was already
  // gone, so the strip action could never fire on a real intake. The stored
  // listing still gets the cleaned text, which is what toListingRow uses.
  const description = normalize(b.description).slice(0, MAX_DESCRIPTION);
  const { text: cleanDescription, removed } = stripContactDetails(description);

  const imei = myanmarDigitsToAscii(String(b.imei ?? '')).replace(/\D/g, '').slice(0, 15);

  const challenge =
    b.challenge && typeof b.challenge === 'object'
      ? {
          code: String(/** @type {any} */ (b.challenge).code || '').trim(),
          expiresAt: String(/** @type {any} */ (b.challenge).expiresAt || ''),
        }
      : null;

  return {
    intake: {
      model,
      storage: String(b.storage || '').trim(),
      grade: String(b.grade || 'B').trim().toUpperCase().slice(0, 1),
      price,
      township: normalize(b.township).slice(0, 64),
      description,          // as written, for the gate to read
      cleanDescription,     // contact details removed, for the store
      imei,
      challenge,
    },
    stripped: removed,
  };
}

/**
 * Decide what happens to a listing, without writing anything.
 * Pure: given the same input and the same known hashes, it returns the same
 * decision. That is what makes the gate testable and appealable.
 *
 * @param {{
 *   intake: Intake,
 *   knownImeiHashes?: Iterable<string>,
 *   currentState?: string,
 *   inspection?: {icloud_locked?:boolean},
 *   paymentProof?: {screenshotOnly?:boolean},
 *   now?: number,
 * }} input
 */
export function decide(input) {
  const { intake } = input;
  const bench = benchmark({ model: intake.model, storage: intake.storage, grade: intake.grade });

  const result = gate({
    model: intake.model,
    storage: intake.storage,
    grade: intake.grade,
    price: intake.price,
    // The raw description, not the cleaned one. The off-platform rule has to
    // see the contact details to strip them.
    description: intake.description,
    // The gate receives the hash, not the serial, so it compares the same
    // identifier the unique index does.
    imeiHash: intake.imei ? hashValue(intake.imei) : '',
    imei: intake.imei,
    challenge: intake.challenge,
    knownImeiHashes: input.knownImeiHashes,
    median: bench.median || 0,
    inspection: input.inspection,
    paymentProof: input.paymentProof,
    now: input.now,
  });

  const nextState = result.verdict === 'hold' ? 'held' : 'inspection';
  const from = input.currentState || 'draft';
  if (!canTransition(from, nextState)) {
    // A caller trying to move a sold listing back into intake is a bug worth
    // surfacing, not a request worth honouring.
    throw new AppError('invalid_state', whyNot(from, nextState) || 'That move is not allowed.', 409);
  }

  return {
    ...result,
    nextState,
    benchmark: bench,
    // The verdict is about state, not price. This is the only place allowed to
    // turn a rule result into a listing status.
    listed: nextState === 'inspection',
  };
}

/**
 * Turn an intake into the row the store will keep.
 * @param {Intake} intake
 * @param {{ nextState:string, codes:string[] }} decision
 * @param {{ id?:string, sellerId?:string, now?:number }} [opts]
 */
export function toListingRow(intake, decision, opts = {}) {
  const now = opts.now ?? Date.now();
  return {
    id: opts.id,
    seller_id: opts.sellerId || '',
    model: intake.model,
    storage: intake.storage,
    grade: intake.grade,
    price_mmk: intake.price,
    imei_last4: intake.imei ? intake.imei.slice(-4) : '',
    imei_hash: intake.imei ? hashValue(intake.imei) : '',
    township: intake.township,
    description: intake.cleanDescription ?? intake.description,
    status: decision.nextState,
    rule_codes: decision.codes,
    challenge_code: intake.challenge?.code || null,
    challenge_expires_at: intake.challenge?.expiresAt || null,
    created_at: new Date(now).toISOString(),
  };
}

/**
 * The full intake, as a route would call it. Kept here so the dev server, the
 * Worker and the tests all run the same sequence.
 *
 * @param {object} deps
 * @param {any} deps.store
 * @param {unknown} deps.raw
 * @param {string} deps.idempotencyKey
 * @param {(listing:any) => boolean|Promise<boolean>} [deps.duplicateCheck]
 */
export async function intakeListing({ store, raw, idempotencyKey }) {
  const key = String(idempotencyKey || '').trim();
  if (!key) throw new AppError('missing_idempotency_key', 'An idempotency key is required.', 400);

  const replay = await store.getIdempotency(`listing:${key}`);
  if (replay) return { .../** @type {any} */ (replay), replayed: true };

  const { intake, stripped } = parseIntake(raw);
  const knownImeiHashes = await store.imeiHashes();
  const decision = decide({ intake, knownImeiHashes });
  const row = toListingRow(intake, decision, { sellerId: String(/** @type {any} */ (raw).seller_id || '') });

  const listing = await store.createListing({ ...row, idempotency_key: key });

  // A hold is not just a status. It is a queue item a person has to see, with
  // the rule that fired and the evidence behind it.
  const holds = [];
  for (const hit of decision.hits) {
    holds.push(await store.addHold({
      listing_id: listing.id,
      rule_code: hit.code,
      action: hit.action,
      evidence: hit.evidence,
    }));
  }

  const result = {
    listing,
    verdict: decision.verdict,
    codes: decision.codes,
    hits: decision.hits,
    holds,
    benchmark: decision.benchmark,
    stripped,
    nextState: decision.nextState,
  };
  await store.putIdempotency(`listing:${key}`, result);
  return result;
}
