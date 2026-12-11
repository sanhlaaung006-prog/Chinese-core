// The operations screens.
//
// Two rules shape this file. First, it renders what the server said and nothing
// else: a hold shows the rule that actually fired, and the inspection form shows
// the checks the server defines, so the two cannot drift. Second, "unknown" is a
// real answer in the inspection form. Pretending to have checked something is
// what this whole product exists to prevent, so the third state is on the form.

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);

const kyat = (n) => `${Number(n || 0).toLocaleString('en-US')} Ks`;

/** @param {string} path @param {RequestInit} [init] */
async function api(path, init) {
  const res = await fetch(path, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.message || `Request failed (${res.status})`);
    // @ts-ignore
    err.code = body.error || 'http_error';
    // @ts-ignore
    err.status = res.status;
    throw err;
  }
  return body;
}

/* --------------------------------------------------------------- the queue */

function renderTotals(queue) {
  const block = $('.tot[data-t="blocking"] b');
  const strip = $('.tot[data-t="stripped"] b');
  if (block) block.textContent = String(queue.blocking ?? 0);
  if (strip) strip.textContent = String((queue.count ?? 0) - (queue.blocking ?? 0));
}

function holdMarkup(h) {
  const action = h.action === 'strip' ? 'strip' : 'hold';
  const buttons = h.actions
    .map((a) => {
      const label = a === 'approve_to_inspection' ? 'Approve to inspection' : 'Keep held';
      const cls = a === 'approve_to_inspection' ? 'btn' : 'btn ghost';
      return `<button class="${cls}" data-act="${esc(a)}" data-hold="${esc(h.hold_id)}">${esc(label)}</button>`;
    })
    .join('');

  return `
    <article class="hold" data-action="${action}">
      <div class="hold-main">
        <h3>${esc(h.model)} ${esc(h.storage)}</h3>
        <p class="hold-meta">
          Grade ${esc(h.grade)} · <span class="price">${kyat(h.price_mmk)}</span>
          · ${esc(h.township || 'no township')} · ${esc(h.status)}
        </p>
        <div class="rule">
          <code>${esc(h.rule_code)}</code>
          <span class="title">${esc(h.rule_title)}</span>
        </div>
        <p class="what">${esc(h.rule_what)}</p>
        <p class="evidence"><b>Evidence.</b> ${esc(h.evidence_summary)}</p>
      </div>
      <div class="hold-side">
        <p class="when">${esc(new Date(h.created_at).toLocaleString('en-GB'))}</p>
        ${buttons}
      </div>
    </article>`;
}

async function loadQueue() {
  const box = $('#queue');
  try {
    const queue = await api('/api/ops/holds');
    renderTotals(queue);
    if (!queue.items.length) {
      box.innerHTML = '<p class="empty">Nothing is held. Every listing has cleared the rules or is already in inspection.</p>';
      return;
    }
    box.innerHTML = queue.items.map(holdMarkup).join('');
  } catch (err) {
    box.innerHTML = `<p class="empty">The queue could not be loaded: ${esc(err.message)}</p>`;
  }
}

function note(msg, tone = 'plain') {
  const box = $('#verdict');
  if (!box) return;
  box.hidden = false;
  box.dataset.v = tone;
  box.innerHTML = `<p>${esc(msg)}</p>`;
}

$('#queue')?.addEventListener('click', async (e) => {
  const btn = /** @type {HTMLElement} */ (e.target).closest('button[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  const holdId = btn.dataset.hold;
  const by = window.prompt('Your name, for the record. A decision without a name is not a decision.');
  if (!by) return;
  btn.disabled = true;
  try {
    const r = await api(`/api/ops/holds/${encodeURIComponent(holdId)}`, {
      method: 'POST',
      body: JSON.stringify({ resolution: act, by }),
    });
    if (act === 'approve_to_inspection') {
      note(`${r.listing.model} moved to inspection. It is not listed: the eight checks still have to be run with the phone in hand.`, 'passed');
    } else {
      note('Kept held. The seller can appeal with a receipt or a second challenge code.', 'failed');
    }
    await loadQueue();
    await loadInspections();
  } catch (err) {
    note(`Nothing changed: ${err.message}`, 'failed');
    btn.disabled = false;
  }
});

/* ---------------------------------------------------------- inspection form */

let CHECKS = [];

function checkMarkup(c) {
  const name = `chk_${c.id}`;
  return `
    <div class="check">
      <p class="check-label">
        ${esc(c.label)}${c.required ? '<span class="check-req">required</span>' : ''}
        <span>${esc(c.how || '')}</span>
        ${c.failMeans ? `<span class="fail-means">If it fails: ${esc(c.failMeans)}</span>` : ''}
      </p>
      <div class="seg" role="radiogroup" aria-label="${esc(c.label)}">
        <label><input type="radio" name="${name}" value="ok"><span>Pass</span></label>
        <label><input type="radio" name="${name}" value="fail"><span>Fail</span></label>
        <label><input type="radio" name="${name}" value="unknown" checked><span>Unknown</span></label>
      </div>
    </div>`;
}

async function loadChecks() {
  const body = await api('/api/inspections/checks');
  CHECKS = body.checks || [];
  const box = $('#checks');
  if (box) box.innerHTML = CHECKS.map(checkMarkup).join('');
  // A closed group is still a group: each radio needs a name to be exclusive,
  // which the markup above gives it.
  box?.addEventListener('change', (e) => {
    const t = /** @type {HTMLInputElement} */ (e.target);
    if (t.type === 'radio') {
      // nothing to sync; the seg styling follows :checked
    }
  });
}

async function loadInspections() {
  const sel = /** @type {HTMLSelectElement} */ ($('#listingId'));
  if (!sel) return;
  const body = await api('/api/listings?status=inspection&limit=50');
  if (!body.items.length) {
    sel.innerHTML = '<option value="">No listing is waiting for an inspection.</option>';
    const submit = /** @type {HTMLButtonElement} */ ($('#form button[type="submit"]'));
    if (submit) submit.disabled = true;
    return;
  }
  sel.innerHTML = body.items
    .map((l) => `<option value="${esc(l.id)}">${esc(l.model)} ${esc(l.storage)} — ${kyat(l.price_mmk)}</option>`)
    .join('');
}

const REASON = {
  icloud_locked: 'The phone is still signed in to an account. It is not the shop\'s to sell, and a buyer could be locked out of it.',
  imei_mismatch: 'The *#06# screen does not show the IMEI on the listing. The phone is not the one that was described.',
  inspection_failed: 'At least one check failed. A phone that fails a required check cannot be listed.',
  inspection_incomplete: 'Not every required check was answered. "Unknown" is an honest answer, but it is not a pass.',
};

$('#form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = /** @type {HTMLFormElement} */ (e.target);
  const data = new FormData(form);
  const listingId = String(data.get('listing_id') || '');
  const inspector = String(data.get('inspector') || '').trim();
  const box = $('#verdict');

  if (!listingId) { note('Choose a listing first.', 'failed'); return; }
  if (!inspector) { note('An inspection needs the name of the person who did it.', 'failed'); return; }

  /** @type {Record<string,string>} */
  const answers = {};
  for (const c of CHECKS) {
    const picked = /** @type {HTMLInputElement|null} */ (form.querySelector(`input[name="chk_${c.id}"]:checked`));
    answers[c.id] = picked?.value || 'unknown';
  }

  const btn = /** @type {HTMLButtonElement} */ (form.querySelector('button[type="submit"]'));
  btn.disabled = true;
  try {
    const r = await api(`/api/inspections/${encodeURIComponent(listingId)}`, {
      method: 'POST',
      body: JSON.stringify({
        inspector,
        answers,
        dialed_imei_last4: String(data.get('dialed_imei_last4') || ''),
      }),
    });
    showVerdict(r);
    await loadInspections();
    await loadQueue();
  } catch (err) {
    note(`The inspection was not recorded: ${err.message}`, 'failed');
  } finally {
    btn.disabled = false;
  }
  if (!box) return;
});

function showVerdict(r) {
  const box = $('#verdict');
  if (!box) return;
  const passed = r.verdict === 'passed';
  const codes = r.codes || [];
  box.hidden = false;
  box.dataset.v = passed ? 'passed' : 'failed';
  const list = codes
    .map((c) => `<li>${esc(REASON[c] || c)}</li>`)
    .join('');
  box.innerHTML = `
    <h3>${passed ? 'Passed. This phone can be listed.' : 'Not listed.'}</h3>
    <p>${passed
      ? 'All required checks passed, so the listing moves to the shop floor.'
      : 'The listing stays out of the shop. The reasons are below, in the order they block.'}</p>
    ${list ? `<ul>${list}</ul>` : ''}`;
}

/* ------------------------------------------------------------------- start */
if (document.getElementById('queue')) {
  loadQueue();
  loadInspections().catch(() => {});
  loadChecks().catch((err) => note(`Could not load the checks: ${err.message}`, 'failed'));
}
