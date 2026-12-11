// The payment ledger. The rule under test is structural: a screenshot never
// marks an order paid, and a provider reference can only be spent once.
import { validatePayment, settleOrder, screenshotIsNotProof, PROVIDERS } from '../src/core/escrow.mjs';

let pass = 0;
const fails = [];
const ok = (n, c, d = '') => {
  if (c) pass++;
  else { fails.push(n); console.log(`  FAIL  ${n}  ${d}`); }
};
const eq = (n, a, b) => ok(n, a === b, `got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

console.log('payment ledger');

const row = (ref, amount, provider = 'kbzpay', verified = null, order = 'ord_1') => ({
  order_id: order, provider, ref_id: ref, amount_mmk: amount, sender: 'Aung Aung',
  received_at: '2026-12-09T00:00:00Z', verified_by: verified,
});
const order = { id: 'ord_1', total_mmk: 300000, status: 'reserved' };

/* ----------------------------------------------------------- validation */
const good = validatePayment(row('KBZ123456', 300000));
ok('a well-formed entry validates', good.ok);
for (const p of PROVIDERS) ok(`provider accepted: ${p}`, validatePayment(row('REF123456', 1000, p)).ok);
eq('unknown provider refused', validatePayment(row('REF123456', 1000, 'paypal')).code, 'unknown_provider');
eq('missing reference refused', validatePayment({ ...row('', 300000) }).code, 'missing_ref_id');
eq('short reference refused', validatePayment(row('AB', 300000)).code, 'missing_ref_id');
eq('a float amount refused', validatePayment(row('REF123456', 3000.5)).code, 'bad_amount');
eq('a negative amount refused', validatePayment(row('REF123456', -5000)).code, 'bad_amount');
eq('a zero amount refused', validatePayment(row('REF123456', 0)).code, 'bad_amount');
eq('an absurd amount refused', validatePayment(row('REF123456', 99_000_000)).code, 'amount_out_of_range');
eq('missing sender refused', validatePayment({ ...row('REF123456', 300000), sender: '' }).code, 'missing_sender');
eq('missing order refused', validatePayment({ ...row('REF123456', 300000), order_id: '' }).code, 'missing_order');

console.log('\nsettlement');
eq('no ledger entries is not paid', settleOrder(order, []).reason, 'no_ledger_entry');
eq('an exact payment settles', settleOrder(order, [row('R1_123456', 300000)]).paid, true);
eq('a short payment does not settle', settleOrder(order, [row('R1_123456', 200000)]).reason, 'underpaid');
eq('two payments can cover one order', settleOrder(order, [row('R1_123456', 150000), row('R2_123456', 150000)]).paid, true);
eq('the same reference twice does not double-count',
  settleOrder(order, [row('R1_123456', 300000), row('R1_123456', 300000)]).paid, false);
eq('a duplicated reference is reported',
  settleOrder(order, [row('R1_123456', 300000), row('R1_123456', 300000)]).reason, 'duplicate_reference');
eq('an overpayment needs a refund', settleOrder(order, [row('R1_123456', 400000)]).reason, 'overpaid_needs_refund');
eq('an overpayment is not settled', settleOrder(order, [row('R1_123456', 400000)]).paid, false);

// cash is real money but has no provider reference, so it needs a named verifier
eq('unverified cash does not count', settleOrder(order, [row('C1', 300000, 'cash')]).paid, false);
eq('verified cash counts', settleOrder(order, [row('C1', 300000, 'cash', 'staff_khaing')]).paid, true);

// rows for a different order must not leak in
eq('another order\'s payment is ignored',
  settleOrder(order, [row('R9_123456', 300000, 'kbzpay', null, 'ord_2')]).paid, false);
eq('a zero-total order is never paid', settleOrder({ id: 'o', total_mmk: 0, status: 'x' }, [row('R1_1', 1000)]).paid, false);

console.log('\nscreenshots');
const proof = screenshotIsNotProof({ screenshot_url: 'https://x/y.jpg', caption: 'paid' });
eq('a screenshot is not a payment', proof.paid, false);
eq('and it says why', proof.reason, 'screenshot_is_not_proof');
ok('it tells the user what would count', /reference/i.test(proof.needs));

// an empty ledger is what a screenshot-only claim looks like in practice
eq('a paid claim with no ledger row is not settled',
  settleOrder(order, []).paid, false);

console.log(`\n${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
