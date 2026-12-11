// The listing state machine.
//
// Every route that changes a status goes through `canTransition`. Not because
// the graph is complicated, but because the alternative is a route that sets
// `status = 'approved'` directly and bypasses the fraud gate — which is exactly
// how a hold queue stops meaning anything.

/** @typedef {'draft'|'held'|'inspection'|'listed'|'reserved'|'sold'|'rejected'} ListingState */

/** @type {Record<ListingState, ListingState[]>} */
export const TRANSITIONS = {
  draft: ['held', 'inspection', 'rejected'],
  // A hold is resolved by a human: approve into inspection, or keep it held.
  held: ['inspection', 'rejected'],
  // Inspection either passes, which lists the item, or fails, which rejects it.
  inspection: ['listed', 'rejected'],
  listed: ['reserved', 'sold', 'rejected'],
  reserved: ['sold', 'listed'],
  sold: [],
  rejected: [],
};

export const TERMINAL = new Set(['sold', 'rejected']);

/**
 * @param {string} from
 * @param {string} to
 * @returns {boolean}
 */
export function canTransition(from, to) {
  const allowed = /** @type {ListingState[]|undefined} */ (
    TRANSITIONS[/** @type {ListingState} */ (from)]
  );
  return Array.isArray(allowed) && allowed.includes(/** @type {ListingState} */ (to));
}

/**
 * Why a move is not allowed, in words a human can act on.
 * @param {string} from
 * @param {string} to
 * @returns {string|null}
 */
export function whyNot(from, to) {
  if (canTransition(from, to)) return null;
  if (TERMINAL.has(String(from))) return `${from} is final; nothing moves out of it.`;
  const allowed = /** @type {ListingState[]|undefined} */ (
    TRANSITIONS[/** @type {ListingState} */ (from)]
  );
  if (!allowed) return `${from} is not a known status.`;
  return `${from} can only move to ${allowed.join(' or ')}.`;
}

/** The states a human must decide about. Drives the ops queue badge. */
export const NEEDS_HUMAN = /** @type {ListingState[]} */ (['held']);
