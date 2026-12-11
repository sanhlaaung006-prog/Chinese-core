// Run every *.test.mjs and report one number.
//
// Listing the files in package.json meant a new suite silently did not run. This
// discovers them, runs each in its own process (so one crash cannot hide the
// others), and exits non-zero if anything failed.
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const testsDir = path.join(here, '..', 'tests');
const files = readdirSync(testsDir)
  .filter((f) => f.endsWith('.test.mjs'))
  .sort();

let passed = 0;
let failed = 0;
const broken = [];

for (const file of files) {
  const run = spawnSync(process.execPath, [path.join(testsDir, file)], {
    encoding: 'utf8',
    timeout: 120_000,
  });
  const out = `${run.stdout || ''}${run.stderr || ''}`;
  const m = out.match(/^(\d+) passed, (\d+) failed/im);
  const p = m ? Number(m[1]) : 0;
  const f = m ? Number(m[2]) : 0;
  passed += p;
  failed += f;
  // A suite that crashes prints no summary; that counts as a failure, not a pass.
  const crashed = !m && run.status !== 0;
  if (crashed) broken.push(file);
  if (f > 0 || crashed || run.status !== 0) {
    console.log(`\n${file}  ${m ? `${p} passed, ${f} failed` : 'CRASHED'}`);
    const detail = out.split('\n').filter((l) => /FAIL|Error|at /i.test(l)).slice(0, 12);
    if (detail.length) console.log(detail.map((l) => `    ${l}`).join('\n'));
  } else {
    console.log(`${file.padEnd(24)} ${String(p).padStart(3)} passed`);
  }
}

console.log(`\n${'='.repeat(44)}`);
console.log(`${files.length} suites · ${passed} passed · ${failed} failed`);
if (broken.length) console.log(`crashed: ${broken.join(', ')}`);
process.exit(failed > 0 || broken.length > 0 ? 1 : 0);
