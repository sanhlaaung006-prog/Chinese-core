// Intent classification.
//
// Deterministic, not a model call. Two reasons: it is instant, and it is the
// thing that decides which tools are reachable, so it must be auditable. A model
// choosing its own permissions is circular.
//
// Four intents force escalation no matter how they are phrased: a dispute, a
// refund, an activation lock, and a claim of having paid. Those are the four
// things an assistant must never resolve on its own.

import { fold } from './normalize.mjs';

export const INTENTS = /** @type {const} */ ([
  'browse',
  'price',
  'inspection',
  'delivery',
  'payment',
  'dispute',
  'other',
]);

/**
 * @typedef {{ intent:string, confidence:number, matched:string[],
 *   forceEscalation:null|string, paymentClaim:boolean }} Classification
 */

/** Ordered: the first group that matches wins, because escalation beats a browse. */
const GROUPS = /** @type {Array<[string, RegExp[], string|null]>} */ ([
  [
    'dispute',
    [
      /\b(?:scam|scammed|fraud|cheat|cheated|stole|stolen|lost my money)\b/,
      /လိမ်လည်/, /ငွေလိမ်/, /လှည့်စား/,
      /\b(?:police|report him|report her|report them)\b/,
      /\b(?:not as described|wrong phone|broken on arrival)\b/,
    ],
    'dispute',
  ],
  [
    'payment',
    [
      /\b(?:i (?:already )?(?:paid|sent|transferred)|already paid|payment made|sent the money)\b/,
      /\b(?:refund|money back|reverse the transfer)\b/,
      /ငွေလွှဲပြီး/, /ငွေပေးပြီး/, /ငွေပြန်အမ်း/,
      /\b(?:kbzpay|kpay|wavepay|wave money|cbpay|aya pay|uabpay)\b/,
      /\b(?:escrow|escrow badge)\b/,
      // A question about how to pay is still a payment question, and payment
      // questions are a person's job: the assistant cannot take or confirm money.
      /\bhow (?:do|can|should) i pay\b/,
      /\bwhere (?:do|can) i pay\b/,
      /\b(?:payment|paying) (?:options?|methods?|details?)\b/,
      /ငွေ ဘယ်လို ပေး/, /ဘယ်မှာ ပေး/,
    ],
    'payment',
  ],
  [
    'inspection',
    [
      /\b(?:inspect|inspection|check the phone|battery health|true ?tone|face ?id|icloud|frp|imei|activation lock)\b/,
      /\b(?:book|appointment|slot|schedule)\b/,
      /စစ်ဆေး/, /ဘက်ထရီ/, /လက်ဗွေ/, /ကင်မရာ/,
    ],
    null,
  ],
  [
    'delivery',
    [/\b(?:delivery|deliver|courier|shipping|ship to|township|how far)\b/, /ပို့ဆောင်/, /မြို့နယ်/, /ပို့ခ/],
    null,
  ],
  [
    'price',
    [
      /\b(?:price|how much|cost|trade ?in|worth|value|cheap|expensive)\b/,
      /ဈေးနှုန်း/, /ဘယ်လောက်/, /ဈေး/,
    ],
    null,
  ],
  [
    'browse',
    [
      /\b(?:do you have|in stock|available|looking for|show me|browse|listings?)\b/,
      /ရှိလား/, /ဈေးကွက်/,
    ],
    null,
  ],
]);

// Explicit payment-claim detection, separate from intent, because the rule is
// absolute: a claim of payment always escalates, whatever else the message says.
const PAID_CLAIM = [
  /\bi (?:already )?(?:paid|sent|transferred)\b/,
  /\balready paid\b/,
  /\bpayment (?:was |is )?(?:made|sent|done)\b/,
  /\bhere is (?:the|my) (?:receipt|screenshot|slip)\b/,
  /ငွေလွှဲပြီး/, /ငွေပေးပြီးပါပြီ/, /ပြေစာ/,
];

// An activation lock is a hard escalation even if the user is only asking.
// A refund request is not a claim of payment. It is its own thing, and it is
// always a person's job.
const REFUND_MENTION = [/\brefund\b/, /\bmoney back\b/, /ငွေပြန်အမ်း/, /ငွေပြန်လွှဲ/];

const LOCK_MENTION = [
  /\b(?:icloud|frp|activation) ?(?:lock|locked)\b/,
  /\b(?:asks? for|asking for) (?:an? )?(?:apple id|google account|password)\b/,
  /အိုင်ကလော့/, /လော့ခ်/,
];

/**
 * @param {string} text already normalised, or raw; folded internally
 * @returns {Classification}
 */
export function classify(text) {
  const t = fold(text);
  const matched = [];
  let intent = 'other';
  let forceEscalation = null;

  const paymentClaim = PAID_CLAIM.some((re) => re.test(t));
  const refundClaim = REFUND_MENTION.some((re) => re.test(t));
  const lockMention = LOCK_MENTION.some((re) => re.test(t));
  // Order matters: a refund is more specific than "payment", and an activation
  // lock is more urgent than either because the handset is unusable.
  if (lockMention) forceEscalation = 'icloud_lock';
  else if (refundClaim) forceEscalation = 'refund';
  else if (paymentClaim) forceEscalation = 'paid_claim';

  for (const [name, patterns, escalate] of GROUPS) {
    const hits = patterns.filter((re) => re.test(t));
    if (hits.length) {
      intent = name;
      matched.push(...hits.map((re) => re.source));
      if (escalate && !forceEscalation) forceEscalation = escalate;
      break;
    }
  }

  // A payment question without a specific claim still needs a person: there is
  // nothing the assistant can verify about a transfer. The reason is `payment`,
  // not `paid_claim`, because nobody has said they paid anything.
  if (intent === 'payment' && !forceEscalation) forceEscalation = 'payment';

  // Confidence is a crude but honest measure: one matched pattern is a guess,
  // several is a stronger read. The assistant does not use it to bluff.
  const confidence = Math.min(1, matched.length ? 0.6 + matched.length * 0.15 : 0.2);
  return { intent, confidence, matched, forceEscalation, paymentClaim };
}
