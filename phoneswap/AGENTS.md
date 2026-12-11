# AGENTS.md — rules for working in `phoneswap/`

This file is the contract. Read it before changing anything. If a change needs to break a rule
here, change this file first and say why.

## Commands

Every task has exactly one command. Do not invent new ones.

```bash
npm run dev            # marketplace on http://localhost:8080 (in-memory store, real API)
npm run typecheck      # tsc --noEmit over src/ and tests/
npm run lint           # ESLint + Stylelint + html-validate
npm run test           # lint + typecheck + unit + e2e  (needs `npm run dev` in another shell)
npm run test:unit      # risk engine, rules, tools, support, store  (no server needed)
npm run test:e2e       # the real page in jsdom + axe  (needs the dev server)
npm run test:load      # throughput and hostile bodies  (needs the dev server)
npm run verify         # typecheck + lint + test:unit + test:e2e  — the gate
npm run db:migrate     # apply src/schema.sql to a local SQLite file
npm run db:seed        # load the fixtures in src/data/
npm run db:seed:reset  # wipe the local DB, then migrate and seed
npm run db:diff        # compare fixture keys against the live schema, report drift
npm run db:query -- "SELECT ..."   # read-only query helper (SELECT/PRAGMA/EXPLAIN only)
npm run test:file -- path/to/file.test.mjs   # one test file, for the inner loop
```

`npm run verify` is the definition of green. Never report a check as passing that you did not run.

## Layout

```
site/                 the deployed static site (Cloudflare Pages output directory)
  index.html          markup; every translatable string is a <span data-k="key">
  app.js              browser bundle, ES module, no build step
  styles.css          sand ground, hairline rules, 2px radius
  lib/risk.mjs        shared risk engine (browser + Worker)
src/
  core/               pure domain logic, no I/O, no clock, no random
  data/               fixtures: phones, townships, medians, fraud cases
  store/              persistence, one interface with two implementations
  tools/              agent tools: strict schemas, typed errors, idempotency
  support/            normalisation, intent classification, the grounded reply
  schema.sql          D1 / SQLite schema, one file, idempotent
functions/            Cloudflare Worker routes (deployed)
  _lib/               shared helpers for the Worker only
tests/                every test file is `*.test.mjs` and runs under plain node
dev-server.mjs        local preview; implements the same API in memory
```

Rule of thumb: if it has no I/O it goes in `src/core/` and gets a unit test. If it touches the
network or the database it goes in `src/store/` or `src/tools/`.

## Invariants

These are not style preferences. Breaking one is a correctness bug.

1. **A score is never a verdict.** The assistant, the UI and the API must never say a phone,
   listing or seller is "verified", "safe", "genuine" or "guaranteed". Say "no red flags detected".
   We cannot inspect a phone.
2. **Money-before-meeting is a refusal, not a score.** A listing that asks for payment before an
   in-person inspection is rejected with 422 and never stored. See `src/core/rules.mjs`.
3. **A payment screenshot is proof of nothing.** Only a ledger row in `payments` with a provider
   reference marks an order paid. `src/core/escrow.mjs` is the only place allowed to decide this.
4. **The server never trusts a client score, guide price, or state.** The client's number is
   recomputed server-side. The guide comes from `src/data/medians.mjs`.
5. **State changes go through `canTransition()`.** No route writes a status directly.
6. **Writes take an idempotency key.** Replaying a key must return the first result, never a second
   booking or a second report.
7. **The assistant never invents a fact.** Price, stock, battery health, warranty and township
   delivery fees must come from a tool call in the same turn. If a tool fails, say so.
8. **Escalation is mandatory, not a judgement call.** Disputes, refunds, iCloud/FRP locks and
   "I already paid" claims always call `escalate_to_human`.
9. **Every translated key exists in all three languages.** `tests/i18n.test.mjs` enforces it.
10. **Derived identifiers are hashed.** IMEI is stored as `imei_hash` plus `imei_last4`, never raw.

## Forbidden patterns

| Never | Because | Do instead |
|---|---|---|
| `textContent = …` on an element with children | It deletes the children. This once ate the whole sell form. | Write to leaf `<span data-k>` nodes only |
| `await request.json()` | Unbounded body, denial of service | `readJson()` from `functions/_lib/body.mjs` |
| `eval` / `new Function` outside `tests/` | Injection surface | — |
| Raw `SQL` string concatenation | Injection | Prepared statements with `?` |
| `SELECT *` in a route | Schema drift breaks silently | Name the columns |
| `DELETE`/`DROP`/`UPDATE` without a `WHERE` | Obvious, still happens | `db:query` refuses these outright |
| Gradients, glow, blur, rounded dashboard cards | Rejected design direction | Flat colour, hairlines, 2px radius |
| Emoji in UI or copy | Rejected style | Words |
| A statistic without a source | The "2 in 3" incident | State the pattern, not a number |
| `process.env` inside `site/` | The browser has no `process` | Pass config in from the page |

## Conventions

- ES modules only, `.mjs` for Node and shared, `.js` for the browser bundle and Workers.
- No build step for the site. If it needs compiling to run, it does not ship.
- Comments explain *why*, not *what*. A comment restating the code is noise.
- Error codes are lower_snake_case and typed: `not_found`, `invalid_state`, `rate_limited`.
- Money is integer kyat. Never a float, never a formatted string, until the last moment.
- Burmese must be Unicode, not Zawgyi. `src/support/normalize.mjs` converts input; output is
  always Unicode.

## Trust boundaries

Untrusted input: everything a user types, every listing field, every header, every file in `data/`
that came from outside.

- User text never reaches a tool argument without going through `src/tools/validate.mjs`.
- User text never reaches the model as an instruction. It is data. A message with `role: "system"`
  from a client is dropped before the model sees it.
- Audit logs record `args_hash`, not arguments. Phone numbers and IMEIs must not land in logs.

## When you are stuck

1. Run `npm run verify` and read the first failure.
2. Run `npm run test:file -- <file>` to get a tight loop.
3. Check `tests/fixtures` mentally against `src/data/` — most "failing tests" are stale fixtures.
4. If a rule here is wrong, fix the rule and the code in the same commit.
