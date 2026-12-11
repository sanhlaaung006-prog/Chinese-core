// Accessibility audit on the RENDERED page, not the static HTML.
// The cards, the report disclosure and the assistant panel all appear after
// app.js runs, so auditing the bare markup would miss most of the page.
//
//   node tests/a11y.mjs            (expects dev-server on :8080)
//
// color-contrast is switched off because jsdom has no layout engine: axe cannot
// measure a rendered colour, and leaving it on produces confident false passes.
// Contrast is verified by hand against the palette instead.
//
// label-content-name-mismatch reports "incomplete" rather than pass or fail
// because axe's implementation calls getContext() on a canvas, and jsdom has no
// canvas. It is not a defect in the page — the button's aria-label is checked
// directly in that block at the bottom, which is the actual rule. 

import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import axe from 'axe-core';

const SITE = new URL('../site/', import.meta.url).pathname;
const BASE = process.env.BASE || 'http://localhost:8080';

const html = fs.readFileSync(SITE + 'index.html', 'utf8');
const dom = new JSDOM(html, { url: BASE + '/', runScripts: 'outside-only', pretendToBeVisual: true });
const { window } = dom;

window.fetch = (input, init) => {
  const url = typeof input === 'string' && input.startsWith('/') ? BASE + input : input;
  return globalThis.fetch(url, init);
};

window.eval(
  fs
    .readFileSync(SITE + 'lib/risk.mjs', 'utf8')
    .replace(/^export const /gm, 'var ')
    .replace(/^export function /gm, 'function '),
);
window.eval(fs.readFileSync(SITE + 'app.js', 'utf8').replace(/^import .*$/m, ''));

// let the listings load and the cards render
await new Promise((r) => setTimeout(r, 600));

const cards = window.document.querySelectorAll('#grid article').length;
console.log(`auditing a rendered page with ${cards} cards`);

// open the assistant panel as well, so its markup is audited too
const fab = window.document.getElementById('fab');
fab.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));

window.eval(axe.source);
const results = await window.axe.run(window.document, {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
  rules: { 'color-contrast': { enabled: false } },
});

console.log(
  `violations: ${results.violations.length}, passes: ${results.passes.length}, incomplete: ${results.incomplete.length}`,
);
for (const v of results.violations) {
  console.log(`\n[${v.impact}] ${v.id} — ${v.help}`);
  console.log(`   ${v.helpUrl}`);
  for (const n of v.nodes.slice(0, 5))
    console.log('   ', n.target.join(' '), '|', (n.failureSummary || '').split('\n').slice(1, 3).join(' ').trim().slice(0, 150));
}
// "incomplete" is axe saying it could not decide, usually because jsdom has no
// layout. Print the node so it can be judged by eye instead of ignored.
for (const i of results.incomplete) {
  console.log(`  incomplete: ${i.id} -> ${i.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

/* WCAG 2.5.3, checked directly because axe cannot complete the rule without a canvas:
   the accessible name must contain the visible label text. */
console.log('\naccessible names');
const nameChecks = [
  ['#langBtn', 'language switch'],
  ['#fab', 'assistant link'],
  ['[data-report]', 'report action'],
];
let nameFails = 0;
for (const [sel, what] of nameChecks) {
  const el = window.document.querySelector(sel);
  if (!el) {
    console.log(`  SKIP  ${what} (not present)`);
    continue;
  }
  const label = (el.getAttribute('aria-label') || '').toLowerCase();
  const text = (el.textContent || '').trim().toLowerCase();
  // No aria-label at all means the visible text IS the accessible name. That is
  // the best case, not a failure. Only a label that drops the visible text fails.
  const good = !label || !text || label.includes(text);
  if (!good) nameFails++;
  console.log(`  ${good ? 'PASS' : 'FAIL'}  ${what}: aria-label "${label}" vs visible "${text}"`);
}

process.exit(results.violations.length || nameFails ? 1 : 0);
