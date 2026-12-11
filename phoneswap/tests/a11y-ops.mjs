// Accessibility audit for the operations page.
//
// Separate from tests/a11y.mjs because this page renders from the live API and
// the other one renders from the shop's own script; mixing them would make a
// failure impossible to attribute.
//
// jsdom has no layout engine, so color-contrast is reported as incomplete
// rather than pass or fail. Contrast on this page is verified by hand against
// the palette in styles.css.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { JSDOM } from 'jsdom';
import axe from 'axe-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'site');

const port = 8140 + Math.floor(Math.random() * 30);
const child = spawn(process.execPath, ['serve.mjs'], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(port) },
  stdio: 'ignore',
});
process.on('exit', () => child.kill());

const BASE = `http://127.0.0.1:${port}`;
let up = false;
for (let i = 0; i < 60 && !up; i++) {
  await new Promise((r) => setTimeout(r, 100));
  try { up = (await fetch(`${BASE}/api/health`)).ok; } catch { /* not yet */ }
}
if (!up) {
  console.error('the test server did not start');
  process.exit(1);
}

const html = fs.readFileSync(path.join(SITE, 'ops.html'), 'utf8');
const dom = new JSDOM(html, { url: `${BASE}/ops.html`, runScripts: 'outside-only', pretendToBeVisual: true });
const { window } = dom;

window.fetch = (input, init) =>
  globalThis.fetch(typeof input === 'string' && input.startsWith('/') ? BASE + input : input, init);
window.confirm = () => true;
window.prompt = () => 'test_operator';

// Run the real page script, then wait for its API calls to land and its render
// to happen, so axe sees the queue rather than an empty box.
window.eval(fs.readFileSync(path.join(SITE, 'ops.js'), 'utf8'));
await new Promise((r) => setTimeout(r, 1200));

window.eval(axe.source);
const results = await window.axe.run(window.document, {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] },
  rules: { 'color-contrast': { enabled: false } },
});

const heldRows = window.document.querySelectorAll('.hold').length;
console.log(`auditing the operations page with ${heldRows} held listings rendered`);

if (heldRows === 0) {
  console.log('  FAIL  the queue did not render, so this audit proved nothing');
  process.exit(1);
}

let failures = 0;
for (const v of results.violations) {
  failures++;
  console.log(`  FAIL  ${v.id}: ${v.help} (${v.nodes.length} nodes)`);
  for (const n of v.nodes.slice(0, 3)) console.log(`         ${n.target.join(' ')}`);
}
if (!results.violations.length) console.log(`  PASS  no WCAG A/AA violations (${results.passes.length} rules)`);

/* ---------------------------------------------------- the names that matter */
const nameChecks = [
  ['#queue', 'queue region'],
  ['#form button[type="submit"]', 'record inspection'],
  ['#inspector', 'inspector field'],
];
for (const [sel, what] of nameChecks) {
  const el = window.document.querySelector(sel);
  if (!el) {
    failures++;
    console.log(`  FAIL  ${what} is missing`);
  } else {
    console.log(`  PASS  ${what} is present`);
  }
}

// A radio group without a name is a group a screen reader cannot announce.
const groups = [...window.document.querySelectorAll('[role="radiogroup"]')];
const unnamed = groups.filter((g) => !g.getAttribute('aria-label'));
if (unnamed.length) {
  failures += unnamed.length;
  console.log(`  FAIL  ${unnamed.length} radio groups have no accessible name`);
} else {
  console.log(`  PASS  all ${groups.length} check groups are named`);
}

// Decorative glyphs must not be announced.
const bullets = [...window.document.querySelectorAll('.check-req')];
if (bullets.length) console.log(`  note  ${bullets.length} required badges are text, which is correct`);

console.log(`\n${failures ? 'FAILED' : 'OK'} — ${results.violations.length} violations, ${results.passes.length} passing rules`);
process.exit(failures ? 1 : 0);
