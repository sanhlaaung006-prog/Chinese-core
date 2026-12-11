// The ops hold queue.
//
// A hold is only useful if a person can see what fired, read the evidence, and
// decide. So this module exposes exactly that: the item, its rule codes, its
// evidence in a form a non-engineer can read, and two actions.
//
//   approve_to_inspection   the hold was wrong, or the seller explained it.
//                           The listing moves to inspection, not to listed.
//   keep_held               the hold stands. The seller is told which rule.
//
// There is deliberately no "approve and list" button. A human clearing a fraud
// hold is not the same as a human confirming the phone works, and collapsing
// those two decisions is how a marketplace ends up selling a locked handset.

import { AppError, notFound } from './errors.mjs';
import { canTransition, whyNot } from './states.mjs';
import { RULES } from './rules.mjs';

/** Human-readable explanation per rule, for the queue and the seller's notice. */
export const RULE_TEXT = {
  [RULES.DUPLICATE_IMEI]: {
    title: 'Same IMEI already listed',
    what: 'The hash of this IMEI already appears on a visible listing.',
    check: 'Ask for the receipt and the box. Compare every digit, not just the last four. If two people hold the same handset, one of them does not own it.',
  },
  [RULES.PRICE_UNDER_MEDIAN]: {
    title: 'Price far under the median',
    what: 'The asking price is below 70% of the median for this model, storage and grade.',
    check: 'A real bargain exists, but it is rare. Ask why. An urgent reason plus a low price is the classic combination.',
  },
  [RULES.CHALLENGE_MISSING]: {
    title: 'Ownership challenge not done',
    what: 'The seller has not completed the challenge code, so nobody has shown they hold the handset.',
    check: 'Re-run the challenge. It takes one minute and is the cheapest proof of possession available.',
  },
  [RULES.CHALLENGE_EXPIRED]: {
    title: 'Challenge code expired',
    what: 'The challenge was started but not finished in time.',
    check: 'Re-run it so the code is fresh. An expired code proves nothing.',
  },
  [RULES.OFF_PLATFORM_CONTACT]: {
    title: 'Contact details in the listing',
    what: 'A phone number or messaging handle was found and removed from the text.',
    check: 'The listing is visible again once cleaned. Nothing to approve here.',
  },
  [RULES.DEPOSIT_FIRST]: {
    title: 'Asks for money before meeting',
    what: 'The text asks for payment or a deposit before an in-person inspection.',
    check: 'Escrow badge removed. If this becomes a publish attempt, it is refused outright.',
  },
  [RULES.PAYMENT_SCREENSHOT_ONLY]: {
    title: 'Payment claimed by screenshot',
    what: 'Someone says the order is paid and offers an image as the proof.',
    check: 'Ask for the provider reference and the sender name, then check the statement. A screenshot is not a payment.',
  },
  [RULES.ACTIVATION_LOCK]: {
    title: 'iCloud or FRP locked',
    what: 'The inspection found an activation lock.',
    check: 'This is a hard stop. An activation-locked handset cannot be used by its buyer.',
  },
};

/**
 * The queue, newest first, with everything a person needs to decide.
 * Evidence is summarised in words; raw JSON stays for the record but is not
 * what the operator reads.
 *
 * @param {{ store:any, limit?:number }} deps
 */
export async function holdQueue({ store, limit = 50 }) {
  const holds = await store.listHolds({ status: 'open' });
  const items = [];
  for (const hold of holds.slice(0, limit)) {
    const listing = await store.getListing(hold.listing_id);
    if (!listing) continue; // a listing deleted under a hold is not actionable
    const text = RULE_TEXT[/** @type {keyof typeof RULE_TEXT} */ (hold.rule_code)];
    items.push({
      hold_id: hold.id,
      listing_id: listing.id,
      model: listing.model,
      storage: listing.storage,
      grade: listing.grade,
      price_mmk: listing.price_mmk,
      township: listing.township,
      status: listing.status,
      rule_code: hold.rule_code,
      action: hold.action,
      rule_title: text?.title || hold.rule_code,
      rule_what: text?.what || '',
      rule_check: text?.check || '',
      evidence: hold.evidence,
      evidence_summary: summariseEvidence(hold.rule_code, hold.evidence),
      created_at: hold.created_at,
      actions:
        hold.action === 'hold'
          ? ['approve_to_inspection', 'keep_held']
          : ['keep_held'], // a strip is already applied; there is nothing to approve
    });
  }
  return {
    count: items.length,
    // A strip is never a blocker, so counting it as one would make the queue
    // look worse than it is and train operators to ignore it.
    blocking: items.filter((i) => i.action === 'hold').length,
    items,
  };
}

/**
 * Turn evidence into one line an operator can read without knowing the schema.
 * @param {string} code
 * @param {Record<string, unknown>} evidence
 */
export function summariseEvidence(code, evidence = {}) {
  const e = evidence || {};
  switch (code) {
    case RULES.PRICE_UNDER_MEDIAN: {
      const price = Number(e.price) || 0;
      const median = Number(e.median) || 0;
      const pct = Math.round((Number(e.ratio) || 0) * 100);
      return `${price.toLocaleString('en-US')} kyat against a ${median.toLocaleString('en-US')} median (${pct}%).`;
    }
    case RULES.DUPLICATE_IMEI:
      return `IMEI ending ${e.imei_last4 || '????'} already on a visible listing.`;
    case RULES.CHALLENGE_EXPIRED:
      return `Challenge expired at ${e.expires_at || 'an unrecorded time'}.`;
    case RULES.OFF_PLATFORM_CONTACT: {
      const patterns = Array.isArray(e.patterns) ? e.patterns : [];
      const named = patterns.map((p) => (p === 'myanmar_phone' ? 'a phone number' : 'a messaging handle'));
      return named.length ? `Found ${named.join(' and ')}.` : 'Contact details found.';
    }
    case RULES.DEPOSIT_FIRST:
      return 'The description asks for money before a meeting, or a booking fee to hold the phone.';
    case RULES.CHALLENGE_MISSING:
      return 'No challenge code was supplied, so ownership of the handset was never demonstrated.';
    case RULES.PAYMENT_SCREENSHOT_ONLY:
      return 'Payment was claimed with a screenshot and no provider reference in the ledger.';
    case RULES.ACTIVATION_LOCK:
      return 'The phone is still tied to an account, so a buyer would receive a locked handset.';
    default:
      // A code with a structured evidence blob should never print raw JSON at a
      // person. Name the keys, which is honest and readable, rather than the
      // whole object.
      return Object.keys(e).length ? `Recorded: ${Object.keys(e).join(', ')}.` : 'No additional evidence.';
  }
}

/**
 * Decide a hold.
 *
 * @param {{ store:any, holdId:string, resolution:'approve_to_inspection'|'keep_held', by:string }} deps
 */
export async function resolveHold({ store, holdId, resolution, by }) {
  if (!['approve_to_inspection', 'keep_held'].includes(resolution))
    throw new AppError('invalid_resolution', 'That is not a decision this queue can make.', 400);
  if (!String(by || '').trim())
    throw new AppError('missing_operator', 'A decision needs a named operator.', 400);

  const open = await store.listHolds({ status: 'open' });
  const hold = open.find((/** @type {any} */ h) => h.id === holdId);
  if (!hold) throw notFound('Hold');

  const listing = await store.getListing(hold.listing_id);
  if (!listing) throw notFound('Listing');

  if (resolution === 'keep_held') {
    const resolved = await store.resolveHold(holdId, 'keep_held', by);
    return { hold: resolved, listing, moved: false, nextState: listing.status };
  }

  // Approving moves to inspection. Never to listed: the eight checks still have
  // to be run by a person with the phone in their hand.
  const next = 'inspection';
  if (!canTransition(listing.status, next))
    throw new AppError('invalid_state', whyNot(listing.status, next) || 'That move is not allowed.', 409);

  const resolved = await store.resolveHold(holdId, 'approve_to_inspection', by);
  const updated = await store.updateListingStatus(listing.id, next, {
    by,
    reason: `hold ${hold.rule_code} approved`,
  });

  // Every other open hold on the same listing is cleared too. Leaving three
  // stale rows behind makes the queue lie about how much work is waiting.
  for (const other of open) {
    if (other.id !== holdId && other.listing_id === listing.id && other.action === 'hold') {
      await store.resolveHold(other.id, 'approve_to_inspection', by);
    }
  }

  return { hold: resolved, listing: updated, moved: true, nextState: next };
}
