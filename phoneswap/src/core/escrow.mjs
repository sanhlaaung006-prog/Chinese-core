// The payment ledger: the only thing allowed to decide an order is paid.
//
// A payment screenshot is a picture. It is trivially edited, and the single most
// common fraud in Myanmar marketplace trading is a buyer sending a doctored KBZPay
// transfer receipt. So the rule is structural, not a policy note in a doc:
//
//   paid  <=>  a row in `payments` with provider + ref_id + amount + sender
//
// Nothing else. Not a screenshot, not a message from the buyer, not a model's
// reading of a receipt, not the seller saying "he sent it". This module is the
// only place permitted to make that judgement, and `orderStatus` derives paid
// state from the ledger every time rather than trusting a stored flag.

/** Recognised providers. An unknown string is not a provider, it is a typo. */
export const PROVIDERS = /** @type {const} */ ([
  'kbzpay',
  'wavepay',
  'ayapay',
  'cbpay',
  'uabpay',
  'onepay',
  'bank_transfer',
  'cash',
]);

/**
 * @typedef {{
 *   id: string, order_id: string, provider: string, ref_id: string,
 *   amount_mmk: number, sender: string, received_at: string,
 *   verified_by?: string|null,
 * }} Payment
 */

/**
 * Validate a ledger row before it is written. A row that cannot be checked
 * against a provider statement is not a payment record, it is a rumour.
 * @param {Partial<Payment>} row
 * @returns {{ ok:true, value:Payment } | { ok:false, code:string, field:string }}
 */
export function validatePayment(row) {
  const provider = String(row.provider || '').toLowerCase();
  if (!PROVIDERS.includes(/** @type {any} */ (provider)))
    return { ok: false, code: 'unknown_provider', field: 'provider' };

  // The provider reference is the whole point: it is what the ops desk can look
  // up on the provider's own statement. Without it there is nothing to verify.
  const refId = String(row.ref_id || '').trim();
  if (refId.length < 6)
    return { ok: false, code: 'missing_ref_id', field: 'ref_id' };
  if (!/^[A-Za-z0-9._-]+$/.test(refId))
    return { ok: false, code: 'bad_ref_id', field: 'ref_id' };

  const amount = Number(row.amount_mmk);
  if (!Number.isInteger(amount) || amount <= 0)
    return { ok: false, code: 'bad_amount', field: 'amount_mmk' };
  // Anything over 50 million kyat is not a phone. Refuse rather than investigate.
  if (amount > 50_000_000) return { ok: false, code: 'amount_out_of_range', field: 'amount_mmk' };

  const sender = String(row.sender || '').trim();
  if (sender.length < 3) return { ok: false, code: 'missing_sender', field: 'sender' };

  const orderId = String(row.order_id || '').trim();
  if (!orderId) return { ok: false, code: 'missing_order', field: 'order_id' };

  const receivedAt = String(row.received_at || new Date().toISOString());
  if (Number.isNaN(Date.parse(receivedAt)))
    return { ok: false, code: 'bad_date', field: 'received_at' };

  return {
    ok: true,
    value: {
      id: String(row.id || `pay_${refId}`),
      order_id: orderId,
      provider,
      ref_id: refId,
      amount_mmk: amount,
      sender,
      received_at: receivedAt,
      verified_by: row.verified_by ?? null,
    },
  };
}

/**
 * Derive the paid state of an order from its ledger rows.
 *
 * @param {{ id:string, total_mmk:number, status:string }} order
 * @param {Payment[]} ledger every row for this order
 * @returns {{ paid:boolean, covered:number, shortfall:number, duplicateRefs:string[], reason:string|null }}
 */
export function settleOrder(order, ledger) {
  const total = Number(order.total_mmk) || 0;
  const rows = Array.isArray(ledger) ? ledger.filter((p) => p.order_id === order.id) : [];

  // A repeated ref_id is either a double-charge or a replay. Both need a human,
  // and neither may be counted twice toward the total.
  const seen = new Map();
  const duplicateRefs = [];
  let covered = 0;
  for (const row of rows) {
    const key = `${row.provider}:${row.ref_id}`;
    if (seen.has(key)) {
      duplicateRefs.push(row.ref_id);
      continue;
    }
    seen.set(key, true);
    // Cash is a provider with no reference; it is only valid with a verifier.
    if (row.provider === 'cash' && !row.verified_by) continue;
    covered += Number(row.amount_mmk) || 0;
  }

  const shortfall = Math.max(0, total - covered);
  // Overpayment is possible through a fat-finger transfer. It is not fraud, but
  // it does need a refund, so it is never silently called settled.
  const overpaid = covered > total;

  let reason = null;
  if (duplicateRefs.length) reason = 'duplicate_reference';
  else if (covered === 0) reason = 'no_ledger_entry';
  else if (shortfall > 0) reason = 'underpaid';
  else if (overpaid) reason = 'overpaid_needs_refund';

  return {
    paid: covered >= total && total > 0 && duplicateRefs.length === 0 && !overpaid,
    covered,
    shortfall,
    duplicateRefs,
    reason,
  };
}

/**
 * The only sanctioned way to claim an order is paid by screenshot. It cannot
 * succeed, and saying so in code is better than a policy someone can ignore.
 * @param {{ screenshot_url?:string, caption?:string }} proof
 * @returns {{ paid:false, reason:'screenshot_is_not_proof', needs:string }}
 */
export function screenshotIsNotProof(proof) {
  return {
    paid: false,
    reason: 'screenshot_is_not_proof',
    needs: 'A provider reference number plus the sender name, so the desk can check the statement.',
  };
}
