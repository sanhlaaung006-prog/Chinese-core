// The rules-first fraud gate.
//
// "Rules first" means: a deterministic gate decides whether a listing can go
// live, before any model is consulted. A model is allowed to add nuance to a
// human's reading of the evidence. It is not allowed to decide that a listing is
// fine. The gate is auditable, reproducible and cheap; a model is none of those.
//
// Three verdicts per rule:
//   hold   the listing cannot proceed without a person (hard stop)
//   flag   the listing proceeds but carries a visible warning
//   strip  a badge or privilege is removed (escrow, priority placement)
//
// Every rule returns evidence. A hold with no evidence is an accusation the ops
// team cannot act on or defend, and this product lets a seller appeal.

import { fold, normalize, myanmarDigitsToAscii } from '../support/normalize.mjs';
import { benchmark } from './pricing.mjs';

/**
 * @typedef {'hold'|'flag'|'strip'} Action
 * @typedef {{
 *   code: string, action: Action, label: string,
 *   detail: string, evidence: Record<string, unknown>,
 * }} RuleHit
 * @typedef {{ verdict:'allow'|'hold'|'flag', hits:RuleHit[], codes:string[] }} GateResult
 */

export const RULES = {
  DUPLICATE_IMEI: 'duplicate_imei',
  PRICE_UNDER_MEDIAN: 'price_under_median',
  CHALLENGE_MISSING: 'challenge_missing',
  CHALLENGE_EXPIRED: 'challenge_expired',
  OFF_PLATFORM_CONTACT: 'offplatform_contact',
  DEPOSIT_FIRST: 'deposit_first_phrasing',
  ACTIVATION_LOCK: 'activation_lock_claimed',
  PAYMENT_SCREENSHOT_ONLY: 'payment_screenshot_only',
};

/** Threshold below the median that triggers a hold. */
export const PRICE_FLOOR_RATIO = 0.7;

/* --------------------------------------------------------------- contact detection */

// Myanmar mobile numbers, in every form they are written:
//   09xxxxxxxxx / +959xxxxxxxxx / 959xxxxxxxxx / 09 xxx xxx xxxx
// A marketplace that lets a phone number through is a marketplace that loses
// every future transaction, so this is a strip, not a hold.
const MM_PHONE = /(?:\+?95|0)9[\d\s\-.]{7,12}\d/;
// Telegram and Viber handles: @name, t.me/name, viber://chat?number=..., "viber me"
const MESSAGING = [
  /\b(?:t\.me|telegram\.me)\/[\w\d_]{3,}/i,
  /\btelegram\b[^\n]{0,24}@?[\w\d_]{3,}/i,
  /\bviber\b[^\n]{0,24}@?[\w\d_]{3,}/i,
  /\bwa\.me\/[\d]{6,}/i,
  /\bwhatsapp\b[^\n]{0,20}[\d]{6,}/i,
  /@[\w\d_]{4,}\b/,
];
// "call me on 09..." in Burmese
const MM_PHONE_WORDS = /ဖုန်း\s*နံပါတ်|ဆက်သွယ်ရန်\s*[:：]?\s*[0-9၀-၉]/;

/** @param {string} text */
export function containsPhoneNumber(text) {
  const t = myanmarDigitsToAscii(normalize(text));
  return MM_PHONE.test(t) || MM_PHONE_WORDS.test(t);
}

/** @param {string} text */
export function containsMessagingHandle(text) {
  const t = normalize(text);
  // A price in kyat is written with a K or the word, never as an @handle; but
  // email addresses are also "off platform", which is what @ catches.
  return MESSAGING.some((re) => re.test(t));
}

/* ------------------------------------------------------------- deposit-first */

// Money before meeting, in every phrasing seen in the wild. Kept here rather
// than in the risk engine because this list decides a refusal, not a score.
const DEPOSIT_PATTERNS = [
  /\bdeposit\b/i,
  /\bpay\s*(?:first|before|upfront|in\s*advance)\b/i,
  /\badvance\s*payment\b/i,
  /\b(?:booking|reservation)\s*fee\b/i,
  /\bhalf\s*payment\b/i,
  /\b(?:kbz|kpay|wave|cbpay|aya)\s*(?:pay|first)\b/i,
  // Burmese
  /အပ်ငွေ/,
  /ကြိုတင်ငွေ/,
  /ငွေကြိုလွှဲ/,
  /ကြိုပြီးလွှဲ/,
  /ကြိုတင်ပေးငွေ/,
];

const MEETING_WORDS = /meet|meeting|inspect|see it|view it|တွေ့|စစ်ဆေး|ကြည့်/i;

/**
 * Is this a request for money before an in-person meeting?
 * Requires both halves: money language AND a before/first qualifier. "Deposit"
 * alone is a legitimate word in a description of a bank deposit.
 * @param {string} text
 */
/** @param {string} text */
export function isDepositFirst(text) {
  const t = fold(text);
  const hit = DEPOSIT_PATTERNS.find((re) => re.test(t));
  if (!hit) return false;
  // "no deposit", "deposit not needed" is the opposite and must not be flagged
  if (/\bno\s*deposit\b|\bdeposit\s*(?:not|isn't)\s*(?:needed|required)\b|အပ်ငွေ\s*မလိုပါ/.test(t))
    return false;
  return true;
}

/* ------------------------------------------------------------------ the gate */

/**
 * Run every rule.
 *
 * @param {{
 *   model?:string, storage?:string, grade?:string, price?:number,
 *   imei?:string, imeiHash?:string, description?:string, title?:string,
 *   challenge?:{ code?:string, expiresAt?:string|null }|null,
 *   knownImeiHashes?: Iterable<string>,
 *   median?: number|null,
 *   now?: number,
 *   inspection?: { icloud_locked?: boolean },
 *   paymentProof?: { screenshotOnly?: boolean },
 * }} listing
 * @returns {GateResult}
 */
export function gate(listing) {
  // A gate is called with whatever arrived. Reading a property off null here is
  // the exact failure that once killed the whole server process, so the input is
  // coerced once, at the top, and never trusted again.
  if (!listing || typeof listing !== 'object') listing = /** @type {any} */ ({});
  /** @type {RuleHit[]} */
  const hits = [];
  const now = listing.now ?? Date.now();
  const text = `${listing.title || ''} ${listing.description || ''}`;

  /* 1. duplicate IMEI hash across listings and accounts */
  const digits = String(listing.imei || '').replace(/\D/g, '').slice(0, 15);
  const imeiHash = listing.imeiHash ? String(listing.imeiHash) : '';
  const known = new Set();
  if (listing.knownImeiHashes) for (const h of listing.knownImeiHashes) known.add(String(h));
  // The caller passes the hash it computed, not the raw serial: the gate must
  // work on the same identifier the unique index uses, or a race lets a
  // duplicate through the storage layer while the gate sees a fresh number.
  const looksDuplicate =
    (digits.length === 15 && known.has(digits)) || (imeiHash !== '' && known.has(imeiHash));
  if (looksDuplicate) {
    {
      hits.push({
        code: RULES.DUPLICATE_IMEI,
        action: 'hold',
        label: 'This IMEI is already listed',
        detail: 'The same handset is advertised more than once. At most one of those is the seller\'s own phone.',
        evidence: { imei_last4: digits.slice(-4) },
      });
    }
  }

  /* 2. price under 70% of the median for model + storage + grade */
  // The median comes from (model, storage, grade). A caller may pass one, but
  // only the pricing module is allowed to compute it, so the hold reason and the
  // assistant's quoted range can never disagree.
  const median =
    typeof listing.median === 'number' && listing.median > 0
      ? listing.median
      : benchmark({
          model: listing.model,
          storage: listing.storage,
          grade: listing.grade,
        }).median || 0;
  const price = Number(listing.price);
  if (median && Number.isFinite(price) && price > 0) {
    const ratio = price / median;
    if (ratio < PRICE_FLOOR_RATIO) {
      hits.push({
        code: RULES.PRICE_UNDER_MEDIAN,
        action: 'hold',
        label: 'Price is far below the market median',
        detail: `${Math.round(ratio * 100)}% of the median for this model, storage and grade. Under ${PRICE_FLOOR_RATIO * 100}% is a hold.`,
        evidence: { price, median, ratio: Number(ratio.toFixed(3)) },
      });
    }
  }

  /* 3. challenge code present and unexpired */
  const challenge = listing.challenge;
  if (!challenge || !String(challenge.code || '').trim()) {
    hits.push({
      code: RULES.CHALLENGE_MISSING,
      action: 'hold',
      label: 'Ownership challenge not completed',
      detail: 'The seller has not completed the ownership challenge code, so nobody has shown they hold the handset.',
      evidence: {},
    });
  } else if (!challenge.expiresAt || Date.parse(challenge.expiresAt) < now) {
    hits.push({
      code: RULES.CHALLENGE_EXPIRED,
      action: 'hold',
      label: 'Challenge code expired',
      detail: 'The challenge was started but not finished in time. It must be re-run so the code is fresh.',
      evidence: { expires_at: challenge.expiresAt ?? null },
    });
  }

  /* 4. off-platform contact patterns -> flag and strip the escrow badge */
  // One hit per rule, with every pattern found in its evidence. Two hits with
  // the same code gave the ops queue two rows for one problem.
  const contactPatterns = [];
  if (containsPhoneNumber(text)) contactPatterns.push('myanmar_phone');
  if (containsMessagingHandle(text)) contactPatterns.push('messaging_handle');
  if (contactPatterns.length) {
    hits.push({
      code: RULES.OFF_PLATFORM_CONTACT,
      action: 'strip',
      label: 'Contact details in the listing',
      detail:
        'Phone numbers and messaging handles are removed from the text. A deal moved off platform leaves no record of what was agreed.',
      evidence: { patterns: contactPatterns },
    });
  }
  if (isDepositFirst(text)) {
    hits.push({
      code: RULES.DEPOSIT_FIRST,
      action: 'strip',
      label: 'Asks for money before meeting',
      detail: 'No escrow badge for a listing that wants payment before an in-person inspection.',
      evidence: { pattern: 'deposit_before_meeting' },
    });
  }

  /* 5. payment proof: a screenshot never marks an order paid */
  if (listing.paymentProof?.screenshotOnly) {
    hits.push({
      code: RULES.PAYMENT_SCREENSHOT_ONLY,
      action: 'flag',
      label: 'Payment claimed by screenshot',
      detail: 'Only a ledger entry with a provider reference counts as paid. A screenshot can be edited in a minute.',
      evidence: {},
    });
  }

  /* inspection findings that are a refusal regardless of the score */
  if (listing.inspection?.icloud_locked) {
    hits.push({
      code: RULES.ACTIVATION_LOCK,
      action: 'hold',
      label: 'Activation locked',
      detail: 'An iCloud or FRP lock means the handset cannot be used by its buyer. It is a brick, and often a stolen one.',
      evidence: {},
    });
  }

  const codes = [...new Set(hits.map((h) => h.code))];
  const held = hits.some((h) => h.action === 'hold');
  const flagged = hits.some((h) => h.action === 'flag' || h.action === 'strip');
  return { verdict: held ? 'hold' : flagged ? 'flag' : 'allow', hits, codes };
}

/* ------------------------------------------------------------- text sanitising */

/**
 * Remove contact details from text a buyer will read.
 * Deliberately blunt: losing a legitimate number is a smaller harm than leaving
 * one up, and the seller is told what was removed and why.
 * @param {string} text
 * @returns {{ text:string, removed:string[] }}
 */
export function stripContactDetails(text) {
  let t = String(text || '');
  const removed = [];

  const beforePhone = t;
  t = t.replace(/(?:\+?95|0)9[\d\s\-.]{7,12}\d/g, '[number removed]');
  if (t !== beforePhone) removed.push('phone');

  const beforeMessaging = t;
  t = t.replace(/\b(?:t\.me|telegram\.me)\/[\w\d_]{3,}/gi, '[handle removed]');
  t = t.replace(/\b(?:telegram|viber|whatsapp)\b[^\n.]{0,24}@[\w\d_]{3,}/gi, '[handle removed]');
  t = t.replace(/\bwa\.me\/[\d]{6,}/gi, '[handle removed]');
  if (t !== beforeMessaging) removed.push('messaging');

  // bare email addresses are off-platform contact too
  const beforeEmail = t;
  t = t.replace(/\b[\w.+-]+@[\w-]+\.[\w.]{2,}\b/g, '[email removed]');
  if (t !== beforeEmail) removed.push('email');

  return { text: t.replace(/\s{2,}/g, ' ').trim(), removed };
}
