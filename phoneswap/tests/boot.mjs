// Load the real browser app into a jsdom window.
//
// jsdom cannot resolve a bare ES module graph, so the engine is inlined and the
// import line in app.js is swapped for a binding onto window.__RISK. That
// textual surgery is the fragile part of every test in this folder, so it lives
// in one place and every harness imports it. When the import list changes, only
// this file needs to know.
//
// It throws rather than degrading quietly: a harness that silently runs the page
// without the engine still "passes", which is worse than a failure.

import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const SITE = new URL('../site/', import.meta.url).pathname;

// Every symbol app.js is allowed to import. Anything missing here becomes
// undefined inside the page and surfaces as a real crash in the test.
const ENGINE_EXPORTS = ['assess', 'bandOf', 'imeiValid', 'guideWarning', 'guideFor', 'hardStopOf'];

export function boot({ base = 'http://localhost:8080', wait = 500 } = {}) {
  const html = fs.readFileSync(SITE + 'index.html', 'utf8');
  const dom = new JSDOM(html, {
    url: base + '/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  const errors = [];
  window.addEventListener('error', (e) => errors.push(String(e.message)));

  // jsdom has no fetch. Relative API calls go to the dev server.
  window.fetch = (input, init) => {
    const url = typeof input === 'string' && input.startsWith('/') ? base + input : input;
    return globalThis.fetch(url, init);
  };

  // `export const x` -> `var x`, `export function f` -> `function f`, then append
  // an explicit export list so the bindings survive the eval scope.
  const rawEngine = fs.readFileSync(SITE + 'lib/risk.mjs', 'utf8');
  const engine = rawEngine
    .replace(/^export const /gm, 'var ')
    .replace(/^export function /gm, 'function ');

  const missing = ENGINE_EXPORTS.filter((n) => !new RegExp(`^(var|function) ${n}\\b`, 'm').test(engine));
  if (missing.length)
    throw new Error(`engine is missing exports app.js expects: ${missing.join(', ')}`);

  window.eval(`${engine}\nwindow.__RISK = { ${ENGINE_EXPORTS.join(', ')} };`);

  const rawApp = fs.readFileSync(SITE + 'app.js', 'utf8');
  const app = rawApp.replace(
    /^import .*$/m,
    `const { ${ENGINE_EXPORTS.join(', ')} } = window.__RISK;`,
  );
  if (app === rawApp) throw new Error('app.js does not start with an import line the harness can replace');

  window.eval(app);

  return {
    dom,
    window,
    doc: window.document,
    errors,
    ready: new Promise((r) => setTimeout(r, wait)),
    click: (el) => el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })),
    type: (el, value) => {
      el.value = value;
      el.dispatchEvent(new window.Event('input', { bubbles: true }));
    },
    submit: (el) => el.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })),
  };
}

export const SITE_DIR = SITE;
