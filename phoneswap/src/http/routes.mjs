// The HTTP surface, as pure functions over a store.
//
// Nothing here knows about Node's `http`, Cloudflare's `Request`, or a socket.
// Each route takes a plain { method, path, query, body, headers } and returns
// { status, body }. That is what lets the Worker, the dev server and the tests
// share exactly one implementation of the rules — the previous version had the
// dev server reimplement the risk engine, so the two could disagree.
//
// The store is injected. memoryStore for the dev server, D1 for the Worker.

import { AppError } from '../core/errors.mjs';
import { intakeListing } from '../core/intake.mjs';
import { holdQueue, resolveHold } from '../core/ops.mjs';
import { judgeInspection, inspectionGate, CHECKS } from '../core/inspection.mjs';
import { createSupportChat } from '../support/chat.mjs';
import { validatePayment, settleOrder, screenshotIsNotProof } from '../core/escrow.mjs';

/** @typedef {{ store:any, audit?:any }} Deps */

/** @param {number} status @param {any} body */
const json = (status, body) => ({ status, body });

/** @param {string} path */
const parts = (path) => path.split('/').filter(Boolean);

/**
 * Route a request. Returns { status, body } and never throws: an AppError
 * becomes its own status code, and anything else becomes a 500 that does not
 * leak the message.
 *
 * @param {{ method:string, path:string, query?:Record<string,string>,
 *   body?:any, headers?:Record<string,string> }} req
 * @param {Deps} deps
 */
export async function route(req, deps) {
  const { store } = deps;
  const method = String(req.method || 'GET').toUpperCase();
  const raw = String(req.path || '/');
  const [pathname = '/', search = ''] = raw.split('?');
  const p = parts(pathname);
  const query = { ...Object.fromEntries(new URLSearchParams(search || '')), ...(req.query || {}) };
  const body = req.body ?? {};

  try {
    /* ------------------------------------------------------------- health */
    if (p[0] === 'api' && p[1] === 'health' && method === 'GET') {
      return json(200, { ok: true, service: 'phoneswap', store: typeof store.listListings === 'function' });
    }

    /* ----------------------------------------------------------- listings */
    if (p[0] === 'api' && p[1] === 'listings') {
      // POST /api/listings/check — what the seller sees before publishing.
      // Runs the identical gate but writes nothing, so a seller can fix a
      // listing instead of discovering the hold after submitting.
      if (method === 'POST' && p[2] === 'check') {
        const { parseIntake, decide } = await import('../core/intake.mjs');
        const parsed = parseIntake(body);
        const known = await store.imeiHashes();
        const decision = decide({ intake: parsed.intake, knownImeiHashes: known });
        return json(200, {
          verdict: decision.verdict,
          codes: decision.codes,
          hits: decision.hits,
          benchmark: decision.benchmark,
          stripped: parsed.stripped,
          nextState: decision.nextState,
        });
      }

      // POST /api/listings — publish. Requires an idempotency key so a double
      // tap on a slow connection does not make two listings.
      if (method === 'POST' && !p[2]) {
        const key = req.headers?.['idempotency-key'] || body.idempotency_key;
        const result = await intakeListing({ store, raw: body, idempotencyKey: key });
        return json(result.replayed ? 200 : 201, result);
      }

      // GET /api/listings?status=listed&limit=20
      if (method === 'GET' && !p[2]) {
        const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
        const status = query.status || 'listed';
        const items = await store.listListings({ status, limit });
        return json(200, { count: items.length, items });
      }

      if (method === 'GET' && p[2]) {
        const listing = await store.getListing(p[2]);
        if (!listing) throw new AppError('not_found', 'No such listing.', 404);
        const report = await store.getInspection(p[2]);
        return json(200, { listing, inspection: report });
      }
    }

    /* --------------------------------------------------- inspection report */
    if (p[0] === 'api' && p[1] === 'inspections') {
      if (method === 'GET' && p[2] === 'checks') return json(200, { checks: CHECKS });

      // POST /api/inspections/:listingId — record the eight checks.
      if (method === 'POST' && p[2]) {
        const listing = await store.getListing(p[2]);
        if (!listing) throw new AppError('not_found', 'No such listing.', 404);
        if (!String(body.inspector || '').trim())
          throw new AppError('missing_inspector', 'An inspection needs a named inspector.', 400);

        // The *#06# code the phone displays must match the listing's IMEI.
        // This is the one check a seller cannot fake with a description.
        const listed = String(listing.imei_last4 || '');
        const shown = String(body.dialed_imei_last4 || '').replace(/\D/g, '').slice(-4);
        if (listed && shown && listed !== shown) {
          return json(200, {
            verdict: 'failed',
            // `codes` everywhere, not `code` here: a client that reads
            // `codes` on every response must not get undefined from the one
            // check that matters most.
            codes: ['imei_mismatch'],
            gate: { ok: false, codes: ['imei_mismatch'] },
            detail: 'The IMEI on the *#06# screen does not match the listing. The phone is not the one described.',
            report: null,
          });
        }

        const verdict = judgeInspection(body.answers || {});
        const gate = inspectionGate(verdict);
        // A clean inspection is the only thing that can move a phone to listed.
        // A failed one goes back to the seller; an incomplete one stays in
        // inspection, because "we did not check yet" is not a verdict.
        const nextState = gate.ok ? 'listed' : null;
        const report = {
          listing_id: p[2],
          inspector: String(body.inspector).slice(0, 80),
          answers: body.answers || {},
          dialed_imei_last4: shown || null,
          verdict: gate.ok ? 'passed' : 'failed',
          codes: gate.codes,
          gate,
          created_at: new Date().toISOString(),
        };
        await store.saveInspection(report);
        if (nextState && nextState !== listing.status) {
          await store.updateListingStatus(p[2], nextState, {
            by: report.inspector,
            reason: gate.ok ? 'inspection passed' : 'inspection failed',
          });
        }
        return json(201, { verdict: report.verdict, codes: gate.codes, gate, report });
      }
    }

    /* ------------------------------------------------------------- ops queue */
    if (p[0] === 'api' && p[1] === 'ops') {
      // GET /api/ops/holds — the queue.
      if (method === 'GET' && p[2] === 'holds') {
        const limit = Math.min(Math.max(Number(query.limit) || 50, 1), 200);
        return json(200, await holdQueue({ store, limit }));
      }
      // POST /api/ops/holds/:id — approve to inspection, or keep held.
      if (method === 'POST' && p[2] === 'holds' && p[3]) {
        const result = await resolveHold({
          store,
          holdId: p[3],
          resolution: body.resolution,
          by: body.by,
        });
        return json(200, result);
      }
    }

    /* ---------------------------------------------------------------- chat */
    if (p[0] === 'api' && p[1] === 'chat' && method === 'POST') {
      const sessionId = String(body.session_id || req.headers?.['x-session-id'] || '').trim();
      if (!sessionId) throw new AppError('missing_session', 'A session id is required.', 400);
      const text = String(body.message || '');
      if (text.length > 1000) throw new AppError('message_too_long', 'Keep it under 1000 characters.', 400);
      const chat = createSupportChat({ store, sessionId });
      return json(200, await chat.respond(text));
    }

    /* ------------------------------------------------------------- payments */
    if (p[0] === 'api' && p[1] === 'payments' && method === 'POST') {
      // A screenshot is not a payment. The route answers that before it reads
      // any ledger row, so the response cannot be mistaken for a settlement.
      if (body.screenshot_url && !body.ref_id) {
        return json(422, screenshotIsNotProof(body));
      }
      const check = validatePayment(body);
      if (!check.ok) return json(422, check);
      // A payment is a write, so it needs a key. The provider reference is the
      // natural one: a genuine ledger row has exactly one, and using it here
      // means a retried webhook cannot record the same money twice.
      const key = req.headers?.['idempotency-key'] || body.idempotency_key || `pay:${body.provider}:${body.ref_id}`;
      const row = await store.addPayment({ ...body, idempotency_key: key, verified_by: body.verified_by || null });
      return json(201, { ok: true, payment: row });
    }

    if (p[0] === 'api' && p[1] === 'orders' && p[2] && p[3] === 'settle' && method === 'GET') {
      const order = { id: p[2], total_mmk: Number(query.total) || 0, status: query.status || 'reserved' };
      const rows = await store.paymentsFor(p[2]);
      return json(200, settleOrder(order, rows));
    }

    return json(404, { error: 'not_found', message: 'No such route.', path: pathname });
  } catch (err) {
    if (err instanceof AppError) {
      return json(err.status || 400, { error: err.code, message: err.message, field: err.details?.field ?? null });
    }
    // Never leak an internal message to a client. The operator sees it in the
    // log, keyed by the request id the worker attaches.
    const message = err instanceof Error ? err.message : String(err);
    if (deps.audit) deps.audit({ event: 'unhandled', path: req.path, message });
    return json(500, { error: 'internal', message: 'Something on our side failed.' });
  }
}
