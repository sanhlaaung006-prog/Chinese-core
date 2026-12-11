# PhoneSwap MM — a used-phone marketplace that checks for fraud

Buyers browse scored listings, sellers publish through a checker that refuses the common scam
patterns, and a small assistant answers questions in Burmese, English and Chinese.

**The fraud engine is the product.** The assistant is optional help behind a text link — not a
floating button, not the reason anyone visits. It cannot see a phone, so it is deliberately the
quietest thing on the page.

---

## What is real and what is a prototype

| Part | Status |
|---|---|
| Risk engine (`site/lib/risk.mjs`) | **real** — deterministic, tested, explainable |
| IMEI Luhn validation | **real** |
| Scam-pattern detection (Burmese + English) | **real** |
| AI assistant (`functions/api/chat.js`) | **real** — runs on Workers AI, streams, has a persona with hard limits |
| Listings API + D1 schema | **real**, needs a D1 database created |
| Report + auto-block flow | **real**, needs D1 |
| Sample listings | **fake**, labelled as examples in the page footer |
| Payments, escrow, shipping | **not built** — deliberately |

---

## Tooling

Everything runs from `phoneswap/`:

```bash
npm install
npm run dev          # http://localhost:8080 — the marketplace, real API, in-memory store
npm test             # lint + unit + end-to-end, in about ten seconds
npm run test:load    # 600 concurrent reads and 20 hostile request bodies
```

| Command | What it checks |
|---|---|
| `npm run lint` | ESLint (browser + Worker), Stylelint, html-validate |
| `npm run test:unit` | 104 assertions: risk engine, Worker handlers, translations |
| `npm run test:e2e` | the real page in jsdom: every button, every language, report to block |
| `npm run test:a11y` | axe on the rendered page, plus accessible-name checks |
| `npm run test:load` | throughput, hostile bodies, route probing, crash survival |

`npm test` requires the dev server on :8080 (`npm run dev` in another terminal), because the
end-to-end suite talks to the real API rather than mocking it.

### Why jsdom and not a real browser

Chromium will not run in the build sandbox this was developed in — it needs `libnspr4` and there is
no root to install it. jsdom executes the actual `app.js` and `risk.mjs` against the actual
`index.html` and fires real DOM events, which catches logic, state and crash bugs. It cannot catch
layout, CSS or touch-target problems. **Open the page on a phone and tap through it** — that part
is still manual.

---

## Run it locally in five minutes

```bash
cd phoneswap
npx wrangler pages dev site --d1 DB --kv CHAT_KV --ai AI
```

That works **without creating anything**: Pages dev provides local stand-ins. Listings fall back to
the sample data, and the assistant needs a real account (see below).

To try the risk engine on its own, no server needed:

```bash
node -e "import('./site/lib/risk.mjs').then(m=>console.log(m.assess({price:180000,guideMedian:520000,imei:'123456',description:'urgent, deposit first, courier only',meetupOk:false},{})))"
```

---

## Deploy to Cloudflare Pages, free, no card

1. **Push this folder to GitHub.**
2. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Build command: *none*. Output directory: `site`.
4. **Create the database** (optional, for real listings):
   ```bash
   npx wrangler d1 create phoneswap
   npx wrangler d1 execute phoneswap --file=site/schema.sql --remote
   ```
5. **Add the bindings** in the Pages project → Settings → Functions:
   - D1 binding `DB` → your database
   - KV binding `CHAT_KV` (create with `wrangler kv namespace create CHAT_KV`)
   - AI binding `AI` → Workers AI
6. Redeploy. The site now stores real listings.

**Workers AI needs no key and no credit card** — it is a platform binding. The free allowance is
10,000 neurons a day. On `@cf/ibm-granite/granite-4.0-h-micro` that is roughly 2,000 short answers
a day; the Worker caps each IP at 40 messages to keep one person from spending the whole day's
quota.

---

## The fraud engine, in plain terms

Ten weighted signals, added up to a 0–100 score, mapped to four bands. Every signal carries a reason
a person can read, because a score nobody can explain is a score nobody will trust or appeal.

| Signal | Weight | Why it matters |
|---|---|---|
| Price < 55% of guide | 35 | the oldest scam in the book |
| Asks for money before meeting | 30 | **hard stop — the listing is refused, not just scored** |
| IMEI fails its check digit | 24 | fabricated IMEI |
| IMEI already listed | 25 | the same handset advertised twice |
| Number on the report list | 40 | repeat offender |
| Refuses in-person inspection | 22 | cannot verify what is being sold |
| Will not meet in public | 14 | removes the only protection a buyer has |
| New account, expensive item | 12 | weak alone, telling in combination |
| Urgency language | 5–12 | stronger when the price is also low |
| Not original photos | 8 | nobody has seen the actual phone |
| No IMEI given | 10 | unverifiable |

**Bands:** 0–24 low · 25–49 check first · 50–74 high · 75–100 do not proceed.

The score is computed **server-side on insert**; the client's number is ignored. The engine lives in
one file shared by browser and Worker, so the rules cannot drift apart.

### What it deliberately does not do

- **It does not verify the phone is genuine.** It cannot. The UI says so twice, in the hero and in
  the "how we check" section, because a marketplace that claims otherwise is liable the first time
  a buyer gets a stolen handset.
- **It does not score people.** Only listings. Scoring a seller by name would be defamation risk
  with no appeal process.
- **It does not use an LLM to detect fraud.** LLMs are inconsistent and unexplainable. A weighted
  rules engine is auditable, testable, free, and a human can argue with it.

---

## The assistant's limits

`functions/_lib/persona.mjs` contains its constitution. The two rules that matter:

1. **Never say a listing or phone is "verified", "safe" or "genuine."** It may say *no red flags were
   detected*. It cannot inspect a phone.
2. **Never ask for or repeat an IMEI, account number, or card number.** If a user sends one, tell
   them to delete it.

It also refuses to help fake an IMEI or hide damage, and offers the honest version of the task
instead.

---

## Cost at rest

| Service | Free allowance | What breaks first |
|---|---|---|
| Cloudflare Pages | unlimited static bandwidth | nothing, realistically |
| Workers AI | 10,000 neurons/day | 2,000 short answers, or 40 per IP per day by the Worker's own cap |
| D1 | 5M reads + 100K writes/day | a very busy day of new listings |
| KV | 100K reads, 1K writes/day | **1,000 chat messages a day** — the first thing to hit |

KV's 1,000 writes a day is the real ceiling on the assistant. Past that, move the throttle to D1 or
accept that the chat pauses when the marketplace is busy. That is a good problem, and it is
written here so nobody is surprised by it.

---

## What a real launch would need first

- **A phone-number verification step** (SMS or Viber) before anyone can list. Right now a listing is
  anonymous, which is fine for a prototype and unacceptable in production.
- **A human review queue** for the `high` band. The engine sorts; a person decides.
- **A legal position on storing IMEIs.** This build stores only the last four and a hash. Check what
  is permitted before storing more.
- **A dispute process.** The engine flags, it does not arbitrate.
- **Real photography.** The sample listings have no images at all, which is honest; the production
  version needs a photo upload with EXIF stripped.
