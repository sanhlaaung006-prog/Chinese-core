// Every data-k key must translate into every language.
//
// The original bug this guards against: English was missing from the dictionary,
// so the language button cycled en -> my -> zh -> (stuck). A key that is present
// in the markup but absent from a dictionary silently stays English, which looks
// like a design choice and is actually a hole.
//
//   node tests/i18n.test.mjs

import fs from 'node:fs';

const SITE = new URL('../site/', import.meta.url).pathname;
const html = fs.readFileSync(SITE + 'index.html', 'utf8');
const app = fs.readFileSync(SITE + 'app.js', 'utf8');

let pass = 0;
const fails = [];
const ok = (name, cond, detail = '') => {
  if (cond) { pass++; console.log(`  PASS  ${name}  ${detail}`); }
  else { fails.push(name); console.log(`  FAIL  ${name}  ${detail}`); }
};

// keys that appear in the markup
const keys = [...html.matchAll(/data-k="([^"]+)"/g)].map((m) => m[1]);
const unique = [...new Set(keys)];
console.log(`  ${unique.length} translated keys in the markup`);

// pull each dictionary object out of app.js by evaluating just the dict literal
const dictSrc = app.slice(app.indexOf('const dict = {'), app.indexOf('// English is the source language'));
const dict = new Function(`${dictSrc.replace('const dict =', 'return')}`)();

for (const lang of ['my', 'zh']) {
  const missing = unique.filter((k) => !dict[lang][k] || !String(dict[lang][k]).trim());
  ok(`${lang}: every key has text`, missing.length === 0, missing.join(', '));

  // a translation that is byte-identical to English is suspicious, not proof of a bug
  const same = unique.filter((k) => dict[lang][k] && dict[lang][k].length > 25 && /^[A-Za-z0-9 ,.'’\-—]+$/.test(dict[lang][k]));
  ok(`${lang}: no entry is untranslated English`, same.length === 0, same.join(', '));

  // the right script must be used
  const script = lang === 'my' ? /[\u1000-\u109F]/ : /[\u4E00-\u9FFF]/;
  const noScript = unique.filter((k) => dict[lang][k] && !script.test(String(dict[lang][k])));
  ok(`${lang}: every entry uses the right script`, noScript.length === 0, noScript.join(', '));
}

// every chat welcome string exists, because the assistant falls back to English
for (const lang of ['en', 'my', 'zh']) {
  const m = app.match(new RegExp(`${lang}:'([^']{20,})'`, 'g')) || [];
  ok(`welcome text exists for ${lang}`, m.length > 0);
}

// no emoji, no exclamation marks anywhere in the dictionaries
const allStrings = Object.values(dict).flatMap((d) => Object.values(d));
const emoji = allStrings.filter((v) => /\p{Extended_Pictographic}/u.test(String(v)));
ok('no emoji in any translated string', emoji.length === 0, emoji.slice(0, 2).join(' | '));
const shouty = allStrings.filter((v) => /!/.test(String(v)));
ok('no exclamation marks in any translated string', shouty.length === 0, shouty.slice(0, 2).join(' | '));

console.log(`\n${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
