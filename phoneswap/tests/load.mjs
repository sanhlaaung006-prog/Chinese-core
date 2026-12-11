// Load and hostile-input test against a running dev-server.
//
//   node tests/load.mjs                 (600 reads, 40 at a time)
//   node tests/load.mjs 2000 80         (heavier)
//
// Every hostile body below is a real class of abuse: a JSON null once killed the
// process with a TypeError on the first property read, and an enormous price
// once scored as low risk because it beat every "too cheap" check.

const BASE = process.env.BASE || 'http://localhost:8080';
const READS = Number(process.argv[2] || 600);
const CONC = Number(process.argv[3] || 40);

let pass = 0;
const fails = [];
const ok = (name, cond, detail = '') => {
  if (cond) { pass++; console.log(`  PASS  ${name}  ${detail}`); }
  else { fails.push(name); console.log(`  FAIL  ${name}  ${detail}`); }
};

/* ---------------------------------------------------------------- throughput */
console.log('======== LOAD ========');
const lat = [];
const codes = {};
let bad = 0;
let done = 0;

while (done < READS) {
  const batch = Math.min(CONC, READS - done);
  const res = await Promise.all(
    Array.from({ length: batch }, async () => {
      const t = performance.now();
      const r = await fetch(BASE + '/api/listings');
      lat.push(performance.now() - t);
      return r.status;
    }),
  );
  for (const st of res) {
    codes[st] = (codes[st] || 0) + 1;
    if (st !== 200) bad++;
  }
  done += batch;
}
lat.sort((a, b) => a - b);
const p = (q) => lat[Math.min(lat.length - 1, Math.floor(lat.length * q))].toFixed(1);

console.log(`  ${READS} reads, ${CONC} concurrent`);
console.log(`  status codes     ${JSON.stringify(codes)}`);
console.log(`  p50 / p95 / p99  ${p(0.5)} / ${p(0.95)} / ${p(0.99)} ms`);
console.log(`  max              ${lat[lat.length - 1].toFixed(1)} ms`);
ok('every read returned a listing page', bad === 0, `${bad} bad`);
ok('p95 under 500ms', Number(p(0.95)) < 500, `${p(0.95)} ms`);

/* ------------------------------------------------------------ hostile bodies */
console.log('\n======== HOSTILE INPUT ========');
const post = async (body, raw = false) =>
  fetch(BASE + '/api/listings', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: raw ? body : JSON.stringify(body),
  }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));

const valid = { model: 'Test phone', price: 300000, imei: '353918052211378', description: 'meet at the mall' };

const cases = [
  ['empty body', '', true, [400]],
  ['not json', 'hello world', true, [400]],
  ['null', 'null', true, [400]],
  ['array', '[]', true, [400]],
  ['number', '42', true, [400]],
  ['missing model', { price: 300000 }, false, [400]],
  ['missing price', { model: 'x' }, false, [400]],
  ['negative price', { ...valid, price: -100 }, false, [400]],
  ['price as object', { ...valid, price: { a: 1 } }, false, [400]],
  ['price as string', { ...valid, price: '300000' }, false, [201]],
  ['huge price', { ...valid, price: 1e308 }, false, [400]],
  ['price at the ceiling', { ...valid, price: 500_000_000 }, false, [201]],
  ['price over the ceiling', { ...valid, price: 500_000_001 }, false, [400]],
  ['script in model', { ...valid, model: '<script>alert(1)</script>' }, false, [201]],
  ['sql-ish', { ...valid, model: "x'; DROP TABLE listings;--" }, false, [201]],
  ['unicode bomb', { ...valid, model: '𐐀'.repeat(200) }, false, [201]],
  ['emoji only', { ...valid, model: '📱'.repeat(50) }, false, [201]],
  ['huge description', { ...valid, description: 'x'.repeat(2_000_000) }, false, [201, 413]],
  ['deep nesting', { ...valid, model: { a: { b: { c: 1 } } } }, false, [400, 201]],
];
for (const [name, body, raw, expected] of cases) {
  try {
    const r = await post(body, raw);
    ok(name, expected.includes(r.status), `${r.status}`);
  } catch (e) {
    ok(name, false, e.message);
  }
}

/* ------------------------------------------------------------------- routes */
console.log('\n======== ROUTES ========');
const route = async (method, path, body) => {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return r.status;
};
const routes = [
  ['GET', '/nope', 404],
  ['PUT', '/api/listings', 404],
  ['DELETE', '/api/listings', 404],
  ['GET', '/api/chat', 404],
  ['POST', '/api/report', 404],
  ['GET', '/../etc/passwd', 404],
  ['GET', '/lib/../../etc/passwd', 404],
  ['GET', '/%2e%2e/%2e%2e/etc/passwd', 404],
];
for (const [m, p, want] of routes) {
  const got = await route(m, p, m === 'POST' ? {} : undefined);
  ok(`${m} ${p}`, got === want, `${got}`);
}

/* -------------------------------------------------------------- still alive */
const alive = await fetch(BASE + '/').then((r) => r.status).catch(() => 0);
ok('the server is still running after all of that', alive === 200, `${alive}`);

console.log(`\n${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
