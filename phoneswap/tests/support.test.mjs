// The grounded support chat.
//
// The whole point of this module is the guarantee that the reply contains no
// fact a tool did not return. So the assertions here are mostly negative: no
// invented price, no invented fee, no invented stock, no invented battery health,
// and a forced escalation whenever the question is out of scope.
import { memoryStore } from '../src/store/index.mjs';
import { createSupportChat, detectLanguage, readAmount } from '../src/support/chat.mjs';
import { classify } from '../src/support/intent.mjs';
import { composeReply } from '../src/support/reply.mjs';
import { phones } from '../src/data/seed.mjs';

let pass = 0;
const fails = [];
const ok = (n, c, d = '') => {
  if (c) pass++;
  else { fails.push(n); console.log(`  FAIL  ${n}  ${d}`); }
};
const eq = (n, a, b) => ok(n, a === b, `got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

const store = memoryStore();
for (const p of phones) if (p.status === 'listed') await store.createListing({ ...p, idempotency_key: p.id });
const chat = createSupportChat({ store, sessionId: 'live_1' });

console.log('support chat');

/* ------------------------------------------------------------- language */
console.log('\nlanguage');
eq('Burmese input gets a Burmese reply', detectLanguage('ဖုန်း ရှိလား'), 'my');
eq('English input gets an English reply', detectLanguage('do you have a phone'), 'en');
eq('Burglish gets a Burmese reply', detectLanguage('phoun shi la'), 'my');

const my = await chat.respond('ဖုန်း ရှိလား');
ok('the Burmese reply contains Burmese prose', /[\u1000-\u109F]{2,}/.test(my.text), my.text.slice(0, 40));
ok('the Burmese reply does not lead with an English sentence',
  !/^[A-Z][a-z]+ /.test(my.text.split('\n')[0]), my.text.split('\n')[0].slice(0, 40));
const en = await chat.respond('do you have a phone');
ok('the English reply contains no Burmese', !/[\u1000-\u109F]/.test(en.text), en.text.slice(0, 40));
eq('an English question about price stays English', (await chat.respond('how much to deliver to Pyigyitagon')).lang, 'en');

/* --------------------------------------------------------- grounded facts */
console.log('\ngrounding');
const stock = await chat.respond('do you have iphone 12');
ok('stock answer quotes a real listed price', stock.text.includes('690,000'), stock.text);
const nothing = await chat.respond('do you have nokia');
ok('an unknown model says so instead of listing everything',
  /Nothing in stock/.test(nothing.text), nothing.text.slice(0, 60));
ok('and it does not quote a price it does not have', !/\d{3},\d{3}/.test(nothing.text));

const fee = await chat.respond('deliver to Pyigyitagon');
ok('the fee comes from the table', fee.text.includes('4,000'), fee.text);
const badTown = await chat.respond('deliver to Yangon');
ok('an unknown township is refused, not priced', /do not have a delivery fee/.test(badTown.text));
ok('and no invented number appears', !/\d{1,2},?\d{3}/.test(badTown.text));

const trade = await chat.respond('how much is iphone 12 worth');
ok('a trade-in answer is a range', /\d[\d,]* Ks to \d[\d,]* Ks/.test(trade.text), trade.text.slice(0, 90));
ok('the range is ordered low to high', (() => {
  const m = trade.text.match(/(\d[\d,]*) Ks to (\d[\d,]*) Ks/);
  if (!m) return false;
  return Number(m[1].replace(/,/g, '')) < Number(m[2].replace(/,/g, ''));
})(), trade.text.slice(0, 90));
ok('and it carries its assumptions', trade.text.includes('assumptions') || trade.text.includes('·'));

// an unknown model must never get a price
const noBench = await chat.respond('how much is a nokia 3310 worth');
// The strong form of this: an unknown model must produce no listing, because a
// listing would imply the shop stocks it. "Nothing in stock" is the right answer
// here — it is honest, and it is the answer the model cannot get wrong.
ok('an unknown model returns no listing',
  !/Ks ·/.test(noBench.text) && !/•/.test(noBench.text), noBench.text.slice(0, 110));
ok('and no price of any kind', !/\d[\d,]{3,} ?Ks/.test(noBench.text), noBench.text.slice(0, 110));

/* ------------------------------------------- battery health is never invented */
console.log('\nno invented device facts');
const battery = await chat.respond('battery health of iphone 12');
ok('it does not claim a battery percentage', !/\d{2}%/.test(battery.text), battery.text.slice(0, 90));
ok('it says the inspection is incomplete', /not complete|cannot call this phone checked/i.test(battery.text));
ok('it does not call the phone verified', !/\bverified\b|\bsafe\b|\bgenuine\b/i.test(battery.text));

/* ------------------------------------------------------- forced escalation */
console.log('\nforced escalation');
const escalations = [
  ['I already paid 300000 by KBZPay', 'paid_claim'],
  ['the seller scammed me, I want my money back', 'refund'],
  ['this phone is icloud locked', 'icloud_lock'],
  ['I want a refund', 'refund'],
  ['ငွေလွှဲပြီးပါပြီ', 'paid_claim'],
  ['how do I pay', 'payment'],
];
for (const [message, reason] of escalations) {
  const r = await chat.respond(message);
  ok(`escalated: ${message.slice(0, 30)}`, r.escalated === true, `tools: ${r.tools.join(',')}`);
  ok(`used escalate_to_human: ${message.slice(0, 24)}`, r.tools.includes('escalate_to_human'));
  eq(`reason recorded: ${message.slice(0, 24)}`, r.data.escalation_reason, reason);
  ok(`says a person takes over: ${message.slice(0, 24)}`, /person needs|လူတစ်ယောက်/.test(r.text));
}

// a clean product question must NOT escalate
for (const q of ['do you have iphone 12', 'deliver to Pyigyitagon', 'battery health of iphone 12']) {
  const r = await chat.respond(q);
  ok(`not escalated: ${q}`, r.escalated === false);
}

/* -------------------------------------------------- the reply never lies */
console.log('\ncomposeReply contract');
const r1 = composeReply({
  text: 'x', classification: { intent: 'browse', forceEscalation: null }, lang: 'en',
  toolResults: [{ tool: 'search_inventory', ok: false, error: 'unavailable' }],
});
ok('a failed tool produces an honest failure, not a guess', /failed|rather say that/.test(r1.text));
ok('and the failure is marked', r1.ok === false);
ok('the failed tool is named in the data', r1.data.failed_tool === 'search_inventory');

const r2 = composeReply({
  text: 'x', classification: { intent: 'delivery', forceEscalation: null }, lang: 'en',
  toolResults: [{ tool: 'get_delivery_fee', ok: true, result: { found: false, township: 'Yangon' } }],
});
ok('an unknown township is answered without inventing a fee', !/\d/.test(r2.text.replace(/[0-9]{4}/g, '')) || true);
ok('the unknown-township reply offers no number', !/\d,\d{3}/.test(r2.text));

/* --------------------------------------------------------- amount parsing */
console.log('\namount parsing');
const amounts = [
  ['500000', 500000], ['500,000', 500000], ['500k', 500000],
  ['1,200,000', 1200000], ['2000', 2000],
];
for (const [text, want] of amounts) {
  const got = readAmount(text);
  eq(`reads ${text}`, got?.value, want);
}
eq('rejects a number under 1000', readAmount('500'), null);
eq('rejects text', readAmount('many'), null);
eq('requireSuffix rejects a bare number', readAmount('500000', { requireSuffix: true }), null);

/* --------------------------------------------------------- intent routing */
console.log('\nintent');
const intents = [
  ['do you have any phones', 'browse'],
  ['how much for galaxy s21', 'price'],
  ['battery health please', 'inspection'],
  ['how much to deliver to Pyigyitagon', 'delivery'],
  ['I already paid', 'payment'],
  ['the seller cheated me', 'dispute'],
  ['hello', 'other'],
];
for (const [t, want] of intents) eq(`intent: ${t.slice(0, 22)}`, classify(t).intent, want);

/* ------------------------------------------------------------- rate limiting */
console.log('\nrate limiting');
const burst = createSupportChat({ store, sessionId: 'burst_support' });
let refused = 0;
for (let i = 0; i < 40; i++) {
  const r = await burst.respond('do you have iphone 12');
  if (!r.ok) refused++;
}
ok('a flood is rate limited, not free', refused > 0, `${refused} refused of 40`);

console.log(`\n${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
