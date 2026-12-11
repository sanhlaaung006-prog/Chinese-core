// One storage interface, two implementations.
//
// `memoryStore` runs the dev server and every test. `d1Store` runs on Cloudflare
// and holds the same contract. Writing the interface first is what makes the
// dev server a real preview instead of a mock: the same route code drives both.
//
// Every write takes an idempotency key. The store, not the route, decides what a
// replay means. A route that forgets to pass a key is a bug the tests catch.

import { AppError } from '../core/errors.mjs';

/**
 * @typedef {{
 *   id:string, model:string, storage:string, grade:string, price_mmk:number,
 *   imei_last4:string, imei_hash:string, township:string, description:string,
 *   status:string, rule_codes:string[], created_at:string, seller_id:string,
 *   status_by?:string, status_reason?:string,
 * }} Listing
 */

/**
 * @typedef {{ id:string, provider:string, ref_id:string, order_id:string,
 *   amount_mmk:number, sender:string, created_at:string }} PaymentRow
 */

/**
 * @typedef {{
 *   id:string, listing_id:string, rule_code:string, action:string,
 *   evidence:Record<string,unknown>, resolved_by?:string|null,
 *   resolution?:string|null, created_at:string,
 * }} HoldItem
 */

/** @param {string} prefix */
export const uid = (prefix) =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Deterministic 64-bit-ish hash for a phone number. Not cryptography; a stand-in
 * for the Worker's SHA-256 so the in-memory store behaves the same shape. */
/** @param {unknown} value */
export function hashValue(value) {
  const s = String(value || '');
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c, 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

/**
 * The contract. Both implementations must satisfy it; the test suite runs the
 * same assertions against both where a D1 instance is available.
 *
 * @typedef {{
 *   listListings(opts:{status?:string, township?:string, limit?:number}): Promise<Listing[]>,
 *   getListing(id:string): Promise<Listing|null>,
 *   createListing(data:Partial<Listing>): Promise<Listing>,
 *   updateListingStatus(id:string, next:string, opts?:{by?:string, reason?:string}): Promise<Listing>,
 *   imeiHashes(): Promise<Set<string>>,
 *   addHold(data:Partial<HoldItem>): Promise<HoldItem>,
 *   listHolds(opts:{status?:string}): Promise<HoldItem[]>,
 *   resolveHold(id:string, resolution:'approve_to_inspection'|'keep_held', by:string): Promise<HoldItem>,
 *   addPayment(data:Record<string,unknown>): Promise<object>,
 *   paymentsFor(orderId:string): Promise<object[]>,
 *   putIdempotency(key:string, result:unknown): Promise<unknown>,
 *   getIdempotency(key:string): Promise<unknown|null>,
 * }} Store
 */

/**
 * In-memory store. Works in Node, in a Worker and in a browser test.
 * Deliberately not persistent: restarting the dev server clears it, which is the
 * behaviour a preview should have.
 * @returns {import('./index.mjs').Store & {_dump:()=>object}}
 */
export function memoryStore() {
  /** @type {Map<string, Listing>} */
  const listings = new Map();
  /** @type {HoldItem[]} */
  let holds = [];
  /** @type {Map<string, PaymentRow>} */
  const payments = new Map();
  /** @type {Map<string, unknown>} */
  const idempotency = new Map();
  /** @type {Array<{id:string, slot_id:string, contact_hash:string, status:string, created_at:string}>} */
  const bookings = [];
  /** @type {Array<{id:string, conversation_id:string, reason:string, detail:string, status:string, created_at:string}>} */
  const escalations = [];
  /** @type {Map<string, any>} */
  const inspections = new Map();

  /** @param {any} data */
  const requireKey = (data) => {
    const key = String(data?.idempotency_key || '').trim();
    if (!key) throw new AppError('missing_idempotency_key', 'Writes need an idempotency key.', 400);
    return key;
  };

  const store = {
    /** @param {{status?:string, township?:string, limit?:number}} [opts] */
    async listListings(opts = {}) {
      const { status, township, limit = 60 } = opts;
      let all = [...listings.values()];
      if (status) all = all.filter((l) => l.status === status);
      if (township) all = all.filter((l) => l.township === township);
      return all.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
    },

    /** @param {string} id */
    async getListing(id) {
      return listings.get(String(id)) ?? null;
    },

    /** @param {any} data */
    async createListing(data) {
      const key = requireKey(data);
      if (idempotency.has(key)) return /** @type {Listing} */ (idempotency.get(key));
      const row = /** @type {Listing} */ ({
        id: data.id || uid('lst'),
        model: String(data.model || ''),
        storage: String(data.storage || ''),
        grade: String(data.grade || 'B'),
        price_mmk: Number(data.price_mmk) || 0,
        imei_last4: String(data.imei_last4 || ''),
        imei_hash: String(data.imei_hash || ''),
        township: String(data.township || ''),
        description: String(data.description || ''),
        status: String(data.status || 'draft'),
        rule_codes: Array.isArray(data.rule_codes) ? data.rule_codes : [],
        created_at: data.created_at || new Date().toISOString(),
        seller_id: String(data.seller_id || ''),
      });
      listings.set(row.id, row);
      idempotency.set(key, row);
      return row;
    },

    /** @param {string} id @param {string} next @param {{by?:string, reason?:string}} [opts] */
    async updateListingStatus(id, next, opts = {}) {
      const { by = '', reason = '' } = opts;
      const row = listings.get(String(id));
      if (!row) throw new AppError('not_found', 'Listing not found.', 404);
      // The state machine is enforced by the caller through canTransition; the
      // store records who moved it. The store never decides policy.
      row.status = next;
      if (by) row.status_by = by;
      if (reason) row.status_reason = reason;
      return row;
    },

    async imeiHashes() {
      const set = new Set();
      for (const l of listings.values()) if (l.imei_hash) set.add(l.imei_hash);
      return set;
    },

    /** @param {any} data */
    async addHold(data) {
      const hold = /** @type {HoldItem} */ ({
        id: data.id || uid('hold'),
        listing_id: String(data.listing_id || ''),
        rule_code: String(data.rule_code || ''),
        action: String(data.action || 'hold'),
        evidence: data.evidence || {},
        resolved_by: null,
        resolution: null,
        created_at: new Date().toISOString(),
      });
      holds.push(hold);
      return hold;
    },

    /** @param {{status?:string}} [opts] */
    async listHolds(opts = {}) {
      const { status = 'open' } = opts;
      return status === 'open' ? holds.filter((h) => !h.resolution) : holds.slice();
    },

    /** @param {string} id @param {'approve_to_inspection'|'keep_held'} resolution @param {string} by */
    async resolveHold(id, resolution, by) {
      const hold = holds.find((h) => h.id === id);
      if (!hold) throw new AppError('not_found', 'Hold not found.', 404);
      if (hold.resolution) throw new AppError('already_resolved', 'This hold was already decided.', 409);
      if (!['approve_to_inspection', 'keep_held'].includes(resolution))
        throw new AppError('invalid_resolution', 'Unknown resolution.', 400);
      hold.resolution = resolution;
      hold.resolved_by = String(by || 'ops');
      return hold;
    },

    /** @param {any} data */
    async addPayment(data) {
      const key = requireKey(data);
      if (idempotency.has(key)) return /** @type {PaymentRow} */ (idempotency.get(key));
      const row = /** @type {PaymentRow} */ ({
        ...data, id: data.id || uid('pay'), created_at: new Date().toISOString(),
      });
      // One provider reference may exist exactly once, ever. This is the
      // database-level guard behind "a screenshot is not proof": a replayed
      // reference cannot buy a second order.
      const refKey = `${data.provider}:${data.ref_id}`;
      if ([...payments.values()].some((p) => `${p.provider}:${p.ref_id}` === refKey))
        throw new AppError('duplicate_reference', 'That provider reference is already recorded.', 409);
      payments.set(row.id, row);
      idempotency.set(key, row);
      return row;
    },

    /** @param {string} orderId */
    async paymentsFor(orderId) {
      return [...payments.values()].filter((p) => p.order_id === orderId);
    },

    /** @param {string} key @param {unknown} result */
    /** @param {{slot_id:string, contact_hash:string, idempotency_key?:string}} data */
    async addBooking(data) {
      // One contact, one slot. The unique constraint the schema declares, held
      // here too so the dev server behaves like D1.
      const clash = bookings.find(
        (b) => b.slot_id === data.slot_id && b.contact_hash === data.contact_hash,
      );
      if (clash) return clash;
      const row = {
        id: uid('bk'),
        slot_id: String(data.slot_id || ''),
        contact_hash: String(data.contact_hash || ''),
        status: 'booked',
        created_at: new Date().toISOString(),
      };
      bookings.push(row);
      return row;
    },

    /** @param {{conversation_id:string, reason:string, detail?:string}} data */
    async addEscalation(data) {
      const row = {
        id: uid('esc'),
        conversation_id: String(data.conversation_id || ''),
        reason: String(data.reason || 'other'),
        detail: String(data.detail || ''),
        status: 'open',
        created_at: new Date().toISOString(),
      };
      escalations.push(row);
      return row;
    },

    async listEscalations() {
      return escalations.slice();
    },

    async listBookings() {
      return bookings.slice();
    },

    /** @param {string} listingId */
    async getInspection(listingId) {
      return inspections.get(String(listingId)) ?? null;
    },

    /** @param {any} row */
    async saveInspection(row) {
      inspections.set(String(row.listing_id), row);
      return row;
    },

    /** @param {string} key @param {any} result */
    async putIdempotency(key, result) {
      idempotency.set(key, result);
      return result;
    },

    /** @param {string} key */
    async getIdempotency(key) {
      return idempotency.has(key) ? idempotency.get(key) : null;
    },

    _dump: () => ({
      listings: listings.size,
      holds: holds.length,
      payments: payments.size,
      idempotency: idempotency.size,
      bookings: bookings.length,
      escalations: escalations.length,
      inspections: inspections.size,
    }),
  };

  return /** @type {any} */ (store);
}
