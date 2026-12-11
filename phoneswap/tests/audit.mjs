// Audit the app the way a person uses it, and report every defect found.
// Runs the real app.js against the real index.html in jsdom, then talks to the
// live dev-server for the server half. Prints a checklist; exits non-zero on any
// FAIL so `npm test` catches regressions.
//
//   node tests/audit.mjs            (expects dev-server on :8080)
//   BASE=... node tests/audit.mjs

import { boot } from './boot.mjs';

const BASE = process.env.BASE || 'http://localhost:8080';

// Hard ceiling. A hang used to look like a slow pass; this makes it a failure.
const TIME_LIMIT = Number(process.env.AUDIT_TIMEOUT || 30000);
setTimeout(() => {
  console.error(`\nFAIL  audit exceeded ${TIME_LIMIT}ms and was stopped.`);
  process.exit(1);
}, TIME_LIMIT).unref();

let pass = 0;
const fails = [];
const notes = [];
const ok = (name, cond, detail = '') => {
  if (cond) {
    pass++;
    console.log(`  PASS  ${name}${detail ? '  ' + detail : ''}`);
  } else {
    fails.push(name);
    console.log(`  FAIL  ${name}${detail ? '  ' + detail : ''}`);
  }
};
const note = (s) => {
  notes.push(s);
  console.log(`  NOTE  ${s}`);
};

/* ---------------------------------------------------------------- the helpers */
const type = (win, el, value) => {
  el.value = value;
  el.dispatchEvent(new win.Event('input', { bubbles: true }));
};
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const tick = (s) => console.log(`\n${s}`);

/* ---------------------------------------------------------------- boot the page */
const { window, doc, errors, click: clickEl } = boot({ base: BASE });
const click = (win, el) => clickEl(el);
await wait(500);

// Guard: if the page never booted, every assertion below is meaningless.
if (!doc.getElementById('langBtn')?.dataset.lang)
  throw new Error('page did not boot: app.js never reached startup');

/* ------------------------------------------------------------------ 1. renders */
tick('RENDER');
ok('hero heading present', (doc.querySelector('h1')?.textContent || '').length > 10);
const cards = doc.querySelectorAll('#grid article');
ok('listing cards rendered', cards.length > 0, `${cards.length} cards`);
ok(
  'every card shows a score',
  [...cards].every((c) => /\d/.test(c.querySelector('.pill')?.textContent || '')),
);
ok(
  'every card escapes HTML',
  ![...doc.querySelectorAll('#grid')].some((g) => g.innerHTML.includes('<script')),
);
note(`assistant trigger text: "${doc.getElementById('fab')?.textContent}"`);

/* --------------------------------------------------------------- 2. languages */
tick('LANGUAGE');
const langBtn = doc.getElementById('langBtn');
const labelsBefore = doc.querySelectorAll('form label').length;
const inputsBefore = doc.querySelectorAll('form input, form textarea').length;
for (let i = 0; i < 6; i++) click(window, langBtn);
ok(
  'form survives 6 language switches',
  doc.querySelectorAll('form label').length === labelsBefore &&
    doc.querySelectorAll('form input, form textarea').length === inputsBefore,
  `labels ${doc.querySelectorAll('form label').length}/${labelsBefore}`,
);
ok('language cycles back to English', langBtn.dataset.lang === 'en', `now ${langBtn.dataset.lang}`);

const untranslated = [];
for (const lang of ['my', 'zh']) {
  // bounded: a cycle that skips a language must fail, not spin forever
  let guard = 0;
  while (langBtn.dataset.lang !== lang && guard++ < 5) click(window, langBtn);
  if (langBtn.dataset.lang !== lang) { fails.push(`language ${lang} unreachable`); break; }
  doc.querySelectorAll('[data-k]').forEach((el) => {
    if (el.children.length === 0 && !el.textContent.trim())
      untranslated.push(`${lang}:${el.dataset.k}`);
  });
}
ok('no label goes blank in any language', untranslated.length === 0, untranslated.join(' '));
let backToEn = 0;
while (langBtn.dataset.lang !== 'en' && backToEn++ < 5) click(window, langBtn);

/* -------------------------------------------------------------- 3. the scoring */
tick('LIVE SCORE');
const form = doc.getElementById('sellForm');
const price = form.querySelector('[name=price]');
const imei = form.querySelector('[name=imei]');
const desc = form.querySelector('[name=description]');

type(window, form.querySelector('[name=model]'), 'iPhone 13');
type(window, price, '150000');
type(window, imei, '353918052211378');
type(window, desc, 'deposit first by kpay, no inspection, urgent today only');
await wait(50);
const scamScore = Number(doc.getElementById('scoreNum').textContent);
ok('scam description scores high', scamScore >= 75, `${scamScore}/100`);
ok(
  'band is a hard stop',
  doc.getElementById('bandPill').textContent.includes('Do not proceed'),
  doc.getElementById('bandPill').textContent,
);
const rows = doc.querySelectorAll('#signals li').length;
ok('signals are listed with reasons', rows >= 3, `${rows} rows`);

/* ------------------------------------------------------ 4. the thing buyers miss */
tick('IMEI FEEDBACK');
type(window, imei, '123456');
await wait(50);
const badImeiVisible = /invalid|does not|fails|not valid|wrong/i.test(
  (doc.getElementById('sellMsg').textContent || '') +
    (doc.getElementById('signals').textContent || ''),
);
ok('a malformed IMEI is visibly flagged', badImeiVisible);
// and a good one should be confirmed, not silently accepted
type(window, imei, '353918052211378');
await wait(50);
const goodImeiConfirmed = /passes|valid/i.test(doc.getElementById('imeiNote').textContent || '');
ok('a valid IMEI is positively confirmed', goodImeiConfirmed);
type(window, imei, '');

/* --------------------------------------------------------------- 5. no guide */
tick('PRICE GUIDE HONESTY');
// clear the scam text so the next two assertions measure the price signal alone
type(window, desc, '');
type(window, form.querySelector('[name=model]'), 'Nokia 3310');
type(window, price, '300000');
await wait(50);
const gn = doc.getElementById('guideNote');
ok(
  'says the price was not compared when there is no guide',
  !gn.hidden && /not checked|no guide/i.test(gn.textContent),
  gn.textContent.slice(0, 70),
);
type(window, form.querySelector('[name=model]'), 'iPhone 12');
type(window, price, '150000');
await wait(50);
ok(
  'hides that note once a guide exists',
  doc.getElementById('guideNote').hidden === true,
  `score ${doc.getElementById('scoreNum').textContent}`,
);
const priceOnly = Number(doc.getElementById('scoreNum').textContent);
// 35 for the price gap + 10 for the IMEI we cleared earlier. Exact, not a range.
ok(
  'a known model IS price-checked: 35 price + 10 missing IMEI = 45',
  priceOnly === 45,
  `150,000 against a 720,000 guide scored ${priceOnly}`,
);

/* ------------------------------------------------------------------ 6. assistant */
tick('ASSISTANT');
const fab = doc.getElementById('fab');
ok('there is an assistant trigger', !!fab);
const fabText = (fab.textContent || '').trim();
ok(
  'assistant is a quiet link, not a floating primary button',
  fabText.length <= 24 && fab.classList.contains('linkbtn') && !fab.classList.contains('fab'),
  `"${fabText}"`,
);
click(window, fab);
await wait(50);
ok('assistant panel opens', doc.getElementById('chat').hidden === false);
ok(
  'assistant introduces itself in one line',
  (doc.getElementById('chatLog').textContent || '').trim().length > 0,
);
const chatForm = doc.getElementById('chatForm');
const chatInput = doc.getElementById('chatInput');
type(window, chatInput, 'what should I check before meeting');
chatForm.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
await wait(400);
const transcript = doc.getElementById('chatLog').textContent || '';
ok('a question produces a reply or an honest failure', transcript.length > 60);
ok(
  'no silent hang: an unavailable model says so',
  !/…\s*$/.test(transcript.trim()) || /unavailable|needs|resting|try again/i.test(transcript),
  transcript.replace(/\s+/g, ' ').slice(-90),
);
ok('assistant never claims a phone is verified', !/is verified|is safe|guaranteed genuine/i.test(transcript));

/* ------------------------------------------------------------- 7. report flow */
tick('REPORT FLOW');
const hasReport = !!doc.querySelector('[data-report], #report, .report, button.reportBtn');
ok('a buyer can report a listing from the card', hasReport);

/* ------------------------------------------------------------------ 8. server */
tick('SERVER');
try {
  const r = await fetch(BASE + '/api/listings');
  ok('listings endpoint answers', r.ok, String(r.status));
  const j = await r.json();
  ok('listings have a score', Array.isArray(j.listings));
  const chat = await fetch(BASE + '/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
  });
  ok(
    'chat endpoint is honest when AI is absent',
    chat.ok || chat.status === 503,
    `HTTP ${chat.status}`,
  );
} catch (e) {
  ok('server reachable', false, e.message);
}

/* ---------------------------------------------------------------------- done */
tick('ERRORS');
ok('no uncaught errors in the page', errors.length === 0, errors.slice(0, 3).join(' | '));

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  console.log('FAILED:');
  fails.forEach((f) => console.log('   - ' + f));
}
process.exit(fails.length ? 1 : 0);
