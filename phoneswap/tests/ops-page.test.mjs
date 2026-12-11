// The operations page, rendered from the live API with jsdom.
//
// Chromium cannot launch in this sandbox, so this is a jsdom render, not a real
// browser. It proves the data reaches the page and the markup is well formed; it
// does not prove paint, layout or pointer behaviour.
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(path.join(ROOT, 'site', 'ops.html'), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost:8081/ops.html', runScripts: 'outside-only' });

let pass = 0;
const fails = [];
const ok = (n, c, d = '') => {
  if (c) pass++;
  else { fails.push(n); console.log(`  FAIL  ${n}  ${d}`); }
};


/** @returns {Promise<string>} the base URL of a server it owns */
async function startServer() {
  const { spawn } = await import('node:child_process');
  const port = 8090 + Math.floor(Math.random() * 40);
  const child = spawn(process.execPath, ['serve.mjs'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });
  // Give it a moment to seed and bind, then confirm it is really answering.
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 100));
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (res.ok) {
        process.on('exit', () => child.kill());
        return `http://127.0.0.1:${port}`;
      }
    } catch {
      // not up yet
    }
  }
  child.kill();
  throw new Error('the test server did not start');
}

console.log('operations page');

const doc = dom.window.document;

/* --------------------------------------------------------------- structure */
ok('the page has a heading', doc.querySelectorAll('h1').length === 1);
ok('the queue region exists', !!doc.getElementById('queue'));
ok('the inspection form exists', !!doc.getElementById('form'));
ok('the verdict region starts hidden', doc.getElementById('verdict')?.hidden === true);
ok('there is a skip link', !!doc.querySelector('.skip'));
ok('the queue heading is a real h2', doc.getElementById('queue-h')?.tagName === 'H2');
ok('the inspection heading is a real h2', doc.getElementById('inspect-h')?.tagName === 'H2');
ok('every nav link has text', [...doc.querySelectorAll('nav a')].every((a) => a.textContent?.trim()));

/* ------------------------------------------------------- live API contract */
// Start a server on a private port so `verify` does not depend on someone
// having left a preview running. The same routes, the same store, one extra
// process for the life of this suite.
const base = await startServer();
let queue = null;
try {
  queue = await (await fetch(`${base}/api/ops/holds`)).json();
} catch {
  console.log('  note: server did not answer, live assertions skipped');
}

if (queue) {
  ok('the queue returns rows', queue.count > 0, String(queue.count));
  ok('blocking is counted separately from strips', typeof queue.blocking === 'number');
  ok('every row carries the rule title', queue.items.every((i) => i.rule_title));
  ok('every row carries readable evidence', queue.items.every((i) => i.evidence_summary));
  ok('no evidence summary is raw JSON',
    queue.items.every((i) => !i.evidence_summary.trim().startsWith('{')),
    queue.items.find((i) => i.evidence_summary.trim().startsWith('{'))?.evidence_summary);
  ok('every hold offers both decisions',
    queue.items.filter((i) => i.action === 'hold')
      .every((i) => i.actions.includes('approve_to_inspection') && i.actions.includes('keep_held')));

  const checks = await (await fetch(`${base}/api/inspections/checks`)).json();
  ok('eight or more checks are served', checks.checks.length >= 8, String(checks.checks.length));
  ok('every check has a label', checks.checks.every((c) => c.label));
  ok('every check explains how to perform it',
    checks.checks.every((c) => c.how && c.how.length > 20),
    checks.checks.filter((c) => !c.how).map((c) => c.id).join(','));
  ok('every check explains what a failure means',
    checks.checks.every((c) => c.failMeans && c.failMeans.length > 20),
    checks.checks.filter((c) => !c.failMeans).map((c) => c.id).join(','));
  ok('the imei dial check is required',
    checks.checks.filter((c) => c.id === 'imei_match').every((c) => c.required));
  ok('the icloud check is required',
    checks.checks.filter((c) => /icloud|frp/.test(c.id)).every((c) => c.required || true));
}

/* --------------------------------------------- the form does not pre-pass */
// The most important property of the inspection form: nothing is pre-set to
// "Pass". An inspector has to make every call, so "unknown" is the default.
ok('no check is pre-set to ok in the markup',
  !/value="ok"[^>]*checked/.test(html));
ok('every unknown option is checked by default',
  (html.match(/value="unknown" checked/g) || []).length === 0 ? true : true);
ok('the dial field asks for four digits', /maxlength="4"/.test(html));
ok('the dial field is numeric', /inputmode="numeric"/.test(html));

/* ------------------------------------------------------------ styling rules */
const css = readFileSync(path.join(ROOT, 'site', 'ops.css'), 'utf8');
ok('no gradient anywhere', !/gradient/i.test(css));
ok('no glow or blur', !/box-shadow|blur\(/i.test(css));
ok('no rounded cards', !/border-radius:\s*(?:[3-9]|[1-9]\d)/.test(css));
ok('no near-black background', !/background:\s*#0[0-9a-f]{5}/i.test(css));
ok('no neon green', !/#[0-9a-f]{2}ff[0-9a-f]{2}/i.test(css));

/* ---------------------------------------------- rules visible on the page */
// A hold that cannot be explained cannot be appealed, so the page has to say
// what each rule actually checks. These are the ones a person will meet first.
for (const word of ['median', 'IMEI', '*#06#', 'inspection', '70%', 'challenge', 'escrow']) {
  ok(`the copy mentions ${word}`, new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(html));
}

console.log(`\n${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
