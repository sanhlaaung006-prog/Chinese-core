import { assess, bandOf, imeiValid, guideWarning, guideFor } from './lib/risk.mjs';

/* ---------------------------------------------------------------- data
   Sample listings exist so the page works with no backend at all. They are
   clearly labelled as examples in the footer, and none of them is a real
   seller's phone. */
const SAMPLES = [
  { model:'iPhone 12', storage:'128GB', color:'Blue', price:780000, guide:850000,
    imei:'356938035643809', condition:'Used 14 months, battery 89%',
    township:'Chan Aye Thar San', description:'Small scratch on the back, screen perfect. Meet at Diamond Plaza, can show receipt.', age:420 },
  { model:'Samsung Galaxy S21', storage:'256GB', color:'Phantom Grey', price:520000, guide:600000,
    imei:'490154203237518', condition:'Good, minor wear',
    township:'Maha Aung Myay', description:'Selling because I upgraded. Meet at Yadanar Mall, open to inspection.', age:260 },
  { model:'Redmi Note 11', storage:'64GB', color:'Graphite', price:295000, guide:310000,
    imei:'353918052211378', condition:'Fair, small dent',
    township:'Pyigyitagon', description:'Works fine, dent on the corner. Come and test it first.', age:95 },
  { model:'iPhone 11 · "urgent"', storage:'64GB', color:'Black', price:180000, guide:520000,
    imei:'123456', condition:'Like new',
    township:'—', description:'URGENT today only, deposit first by KBZPay, courier only, cannot meet.', age:0, meetupOk:false, photosOriginal:false },
];

const state = { lang:'en', listings:[] };

/* ---------------------------------------------------------------- i18n
   Three languages, because this market reads Burmese first and Chinese for
   the wholesale trade. Only the strings on screen are translated; the risk
   reasons come from the engine in English and Burmese. */
const dict = {
  my: {
    kicker:'မန္တလေး · ဖုန်းအဟောင်း',
    h1:'ဖုန်းအဟောင်း ဝယ်ရင် — ရောင်းသူ တကယ် ပိုင်သလား ဆိုတာ အရေးကြီးတယ်။',
    lede:'ကြော်ငြာ တင်တိုင်း အန္တရာယ် အမှတ် တွက်ပြီးမှ ဖော်ပြပါတယ်။ အမှတ်ရော၊ အကြောင်းရင်းပါ မြင်ရပါမယ်။',
    cta1:'ဖုန်းတွေ ကြည့်မယ်', cta2:'ဖုန်း ရောင်းမယ်',
    proof:'အဖြစ်အများဆုံး လိမ်လည်မှုက မတွေ့ခင် ငွေကြိုတောင်းတာပါ။ အဲဒါကို အမှတ်နိမ့်ပေးတာ မဟုတ်ဘဲ လက်မခံပါဘူး။',
    browse:'ကြော်ငြာ အသစ်များ', loading:'ရယူနေသည်…',
    sellH:'ဖုန်း ရောင်းမယ်',
    sellP:'မှန်မှန် ရေးပါ — အမှတ် နည်းမှာ ဖြစ်ပါမယ်။',
    lmodel:'မော်ဒယ်', lprice:'ရောင်းဈေး (ကျပ်)', limei:'IMEI (၁၅ လုံး)',
    ldesc:'ဖော်ပြချက်', lchecks:'မတင်ခင် စစ်ပါ',
    cmeet:'လူများရှေ့မှာ တွေ့နိုင်ပါတယ်', cphotos:'ပုံတွေက ဒီဖုန်း တကယ့်ပုံပါ',
    lphone:'ဆက်သွယ်ရန် (သီးသန့်)', publish:'စစ်ပြီး တင်မယ်',
    scoreH:'အန္တရာယ် အမှတ်', scoreNote:'အမှတ်က အပြစ်မဟုတ်ပါ။ ငွေမပေးခင် ဘာစစ်ရမလဲ ဆိုတာပါ။',
    howH:'ဘယ်လို စစ်သလဲ',
    s1:'IMEI က စစ်ဆေးချက် အောင်ရမယ်။', s1b:'၁၅ လုံး ဖြစ်ပြီး Luhn စစ်ဆေးချက် အောင်ရမယ်။ ဒါက လုပ်ကြံ နံပါတ်ကို ဖမ်းတာပါ၊ ခိုးထားတဲ့ ဖုန်းကို မဟုတ်ပါဘူး။ ဘူးနဲ့ ပြေစာကို တောင်းကြည့်ပါ။',
    s2:'ဈေးနှုန်း ကို နှိုင်းယှဉ်တယ်။', s2b:'ဈေးအလွန်အမင်း သက်သာတာ လိမ်လည်မှု အဖြစ်ဆုံးပါ။',
    s3:'ငွေကြိုတောင်းတာ လက်မခံပါ။', s3b:'မတွေ့ခင် ငွေတောင်းတာ — ငြင်းပါတယ်။',
    s4:'ညည်းညူခံရတဲ့ နံပါတ်တွေ ပိတ်ပါတယ်။', s4b:'နှစ်ယောက် ညည်းညူရင် ဖြုတ်ပါတယ်။',
    warn:'ဖုန်း စစ်စစ် ဖုန်း ဆိုတာ ကျွန်တော်တို့ ကာမခံပါဘူး။ အနီစက်မရှိဘူး ဆိုတာ ပြောနိုင်တယ်။',
    chatH:'ကိုဖုန်း', chatFoot:'အဖြေတွေ က AI က ထုတ်ပါတယ်။ ဖုန်း မကိုင်ခင် ငွေ မပေးပါနဲ့။',
    chatSub:'ရွေးချယ်နိုင်သော အကူအညီ', chatAsk:'မေးခွန်း မေးပါ', askLink:'ကိုဖုန်းကို မေးမယ်',
  },
  zh: {
    kicker:'曼德勒 · 二手手机',
    h1:'买二手手机，先确认这部机器真的是他的。',
    lede:'每条信息在发布前都会计算风险分。你看到分数、原因和 IMEI 检查说明，不是黑箱。',
    cta1:'看看手机', cta2:'我要出售',
    proof:'最常见的骗局是见面之前先要钱。这类信息我们直接拒绝，而不是给低分。',
    browse:'最新信息', loading:'加载中…',
    sellH:'出售你的手机', sellP:'如实填写，分数自然就低。',
    lmodel:'型号', lprice:'报价（Ks）', limei:'IMEI（15 位）',
    ldesc:'描述', lchecks:'发布前确认',
    cmeet:'可以在公共场合见面', cphotos:'照片是这部真机拍的',
    lphone:'联系方式（不公开）', publish:'检查并发布',
    scoreH:'实时风险分', scoreNote:'分数不是判决。它告诉你在付钱之前该检查什么。',
    howH:'我们怎么查',
    s1:'IMEI 必须通过校验位。', s1b:'真实 IMEI 是 15 位并通过 Luhn 校验。这只能抓伪造的号码，抓不到赃机——赃机的 IMEI 完全合法。请要求看包装盒和收据。',
    s2:'价格与参考价对比。', s2b:'远低于行情，是最古老的骗局。',
    s3:'见面先要钱的信息直接拒绝。', s3b:'诚实的卖家不需要你在拿到手机前付款。',
    s4:'被举报的号码会被屏蔽。', s4b:'同一号码被两人举报即下架。',
    warn:'我们不保证手机是真机——我们无法检验它。我们只能说没有红旗，并告诉你怎么验。',
    chatH:'手机哥', chatFoot:'回答由 AI 生成。拿到手机之前，绝不要先付钱。',
    chatSub:'可选帮助', chatAsk:'提问', askLink:'问手机哥',
  }
};
// English is the source language in the markup, not in the dictionary. Capture it
// once so switching back to English restores it. Without this, the third click of
// the language button left the page stuck in the previous language: the keys were
// found, the translation was missing, and nothing was written.
const SOURCE_EN = new Map();
function captureEnglish() {
  if (SOURCE_EN.size) return;
  document.querySelectorAll('[data-k]').forEach(el => {
    if (el.children.length === 0) SOURCE_EN.set(el.dataset.k, el.textContent);
  });
}
const t = k => state.lang === 'en'
  ? SOURCE_EN.get(k)
  : (dict[state.lang] || {})[k];

function applyLang() {
  document.querySelectorAll('[data-k]').forEach(el => {
    const v = t(el.dataset.k);
    // Only touch leaf nodes. An element with children may be wrapping an input,
    // and textContent would delete it. This bug ate the whole sell form once.
    if (v && el.children.length === 0) el.textContent = v;
  });
  document.documentElement.lang = state.lang === 'my' ? 'my' : state.lang === 'zh' ? 'zh' : 'en';
  renderListings();
  resetChat();
  // Repaint the live score so the panel matches the new language, but never let
  // this abort the localisation: a throw here once left the page half-translated.
  try { const v = currentForm(); paint(assess(v, {}), v); } catch { /* first paint, no form yet */ }
}

/* ---------------------------------------------------------- risk in browser */
const assessed = list => list.map(l => ({ ...l, ...assess(
  { price:l.price, guideMedian:l.guide, imei:l.imei, description:l.description,
    accountAgeDays:l.age, meetupOk:l.meetupOk, photosOriginal:l.photosOriginal },
  {}
) }));

function riskCard(l) {
  const why = l.signals?.length
    ? l.signals.slice(0, 2).map(s => s.label).join(' · ')
    : l.score > 0
      ? `Scored ${l.score}/100 when it was published`
      : 'No red flags · IMEI checked · public meetup';
  return `<article class="card" data-id="${esc(l.id || '')}">
    <h3>${esc(l.model)}</h3>
    <p class="m">${esc(l.storage)} · ${esc(l.color)} · ${esc(l.township)}</p>
    <p class="p">${l.price.toLocaleString('en-US')} Ks</p>
    <p class="pill-row"><span class="pill ${l.band.id}">${l.band.label} · ${l.score}</span></p>
    <p class="why">${esc(why)}</p>
    <div class="acts">
      <span class="tiny">${esc(l.township || 'Mandalay')}</span>
      ${l.id ? `<details class="report">
        <summary class="linkbtn">Report this listing</summary>
        <div class="report-opts" role="group" aria-label="What is wrong with ${esc(l.model)}">
          <button type="button" data-report="${esc(l.id)}" data-reason="stolen">Stolen or not theirs</button>
          <button type="button" data-report="${esc(l.id)}" data-reason="advance_fee">Asked for money first</button>
          <button type="button" data-report="${esc(l.id)}" data-reason="fake_imei">IMEI looks fake</button>
          <button type="button" data-report="${esc(l.id)}" data-reason="not_as_described">Not as described</button>
          <button type="button" data-report="${esc(l.id)}" data-reason="abusive">Abusive</button>
        </div>
      </details>` : ''}
    </div>
  </article>`;
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* -------------------------------------------------------------- listings */
async function loadListings() {
  const grid = document.getElementById('grid');
  grid.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
  let data = null;
  try {
    const r = await fetch('/api/listings', { headers:{ accept:'application/json' } });
    if (r.ok) data = (await r.json()).listings;
  } catch { /* no backend, by design: fall through to samples */ }

  if (data && data.length) {
    state.listings = data.map(d => ({
      ...d,
      band: bandOf(d.risk_score),
      score: d.risk_score,
      signals: Array.isArray(d.signals) ? d.signals : [],
      guide: guideFor(d.model) || d.price,
    }));
    document.getElementById('listState').textContent = `${data.length} listings`;
  } else {
    state.listings = assessed(SAMPLES);
    const el = document.getElementById('listState');
    el.textContent = 'Example listings — the live database is not connected yet.';
  }
  renderListings();
}

function renderListings() {
  const grid = document.getElementById('grid');
  if (!state.listings.length) return;
  grid.innerHTML = state.listings.map(riskCard).join('');
}

/* ------------------------------------------------------------- live score */
const form = document.getElementById('sellForm');
const scoreNum = document.getElementById('scoreNum');
const meterFill = document.getElementById('meterFill');
const bandPill = document.getElementById('bandPill');
const signalsEl = document.getElementById('signals');

function currentForm() {
  if (!form) return { price:0, description:'' };
  const fd = new FormData(form);
  const model = String(fd.get('model') || '');
  return {
    model, price: Number(fd.get('price')) || 0,
    // Look the guide up from the model name so the price check actually runs.
    // Without this the browser scored every listing as if price were unknown.
    guideMedian: guideFor(model),
    imei: fd.get('imei') || '', description: fd.get('description') || '',
    phone: fd.get('phone') || '',
    meetupOk: fd.get('meetupOk') !== null, photosOriginal: fd.get('photosOriginal') !== null,
  };
}

const guideNote = document.getElementById('guideNote');
const imeiNote = document.getElementById('imeiNote');

function paint(result, listing = {}) {
  scoreNum.textContent = result.score;
  meterFill.style.width = result.score + '%';
  meterFill.style.background = result.score < 25 ? 'var(--green)'
    : result.score < 50 ? 'var(--amber)' : 'var(--clay)';
  bandPill.className = 'pill ' + result.band.id;
  bandPill.textContent = result.band.label;
  signalsEl.innerHTML = result.signals.length
    ? result.signals.map(s => `<li><b>${esc(s.label)}</b><span>${esc(s.detail)}</span></li>`).join('')
    : '<li style="border-color:var(--green)"><b>No red flags</b><span>Still check the IMEI and meet in public.</span></li>';

  // What the score did NOT cover. Silence here reads as "all clear", which is a
  // claim this product must never make.
  const gw = guideWarning(listing.price, listing.guideMedian);
  guideNote.hidden = !gw;
  guideNote.textContent = gw || '';

  // A valid IMEI deserves a confirmation, not just the absence of a complaint.
  // A buyer who sees nothing concluded the check never ran.
  const digits = String(listing.imei || '').replace(/\D/g, '');
  if (!digits) {
    imeiNote.hidden = false;
    imeiNote.className = 'tiny';
    imeiNote.textContent = 'No IMEI given — a buyer cannot check the handset.';
  } else if (imeiValid(digits)) {
    imeiNote.hidden = false;
    imeiNote.className = 'tiny ok';
    imeiNote.textContent = 'IMEI passes its check digit. That means it is well formed, not that the phone is not stolen — check it at the meetup.';
  } else {
    imeiNote.hidden = false;
    imeiNote.className = 'tiny';
    imeiNote.textContent = `IMEI is not valid: ${digits.length} digit(s), and the check digit does not match. A real IMEI is 15 digits.`;
  }
}

form.addEventListener('input', () => {
  const v = currentForm();
  paint(assess(v, {}), v);
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const v = currentForm();
  const msg = document.getElementById('sellMsg');
  if (!v.model.trim() || !v.price) { msg.textContent = 'Model and price are required.'; return; }

  const local = assess(v, {});
  paint(local, v);

  // A deposit request is refused locally too, so the rule is visible even offline.
  if (local.signals.some(s => s.id === 'advance')) {
    msg.textContent = 'Refused: a listing that asks for money before inspection cannot be published.';
    return;
  }
  try {
    const r = await fetch('/api/listings', {
      method:'POST', headers:{ 'content-type':'application/json' },
      body: JSON.stringify(v),
    });
    const j = await r.json();
    msg.textContent = r.ok
      ? `Published. Risk ${j.score}/100 (${j.band.label}).`
      : j.refusedReason || j.message || 'Could not publish right now.';
  } catch {
    msg.textContent = 'Backend not connected. Your listing was scored but not published.';
  }
});

/* ---------------------------------------------------------------- reporting
   Free and anonymous. Two independent reports on the same number move it onto
   the blocked list, so the same phone cannot keep being re-listed. */
const grid = document.getElementById('grid');
const reportMsg = document.getElementById('reportMsg');

grid.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-report]');
  if (!btn) return;
  const id = btn.dataset.report;
  const reason = btn.dataset.reason || 'other';
  btn.disabled = true;
  try {
    const r = await fetch('/api/report', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ listingId: id, reason }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      const card = btn.closest('.card');
      card?.classList.add('reported');
      card?.querySelector('details').removeAttribute('open');
      btn.textContent = 'Reported';
      reportMsg.textContent = 'Report received. Two reports on the same number and it is blocked.';
    } else {
      btn.disabled = false;
      reportMsg.textContent = j.message || 'Could not send the report. Try again later.';
    }
  } catch {
    btn.disabled = false;
    reportMsg.textContent = 'No connection. The report was not sent.';
  }
});

/* ------------------------------------------------------------------ chat */
const chat = document.getElementById('chat');
const log = document.getElementById('chatLog');
const fab = document.getElementById('fab');
let history = [];

function resetChat() {
  log.innerHTML = '';
  history = [];
  addMsg('bot', WELCOME[state.lang] || WELCOME.en);
}
const WELCOME = {
  en:'Optional help. Ask about a model, a listing, or what to inspect at a meetup. The score above is the reliable part; I cannot see the phone.',
  my:'ရွေးချယ်နိုင်တဲ့ အကူအညီ။ မော်ဒယ်၊ ကြော်ငြာ ဒါမှမဟုတ် တွေ့တဲ့အခါ ဘာစစ်ရမလဲ မေးပါ။ အပေါ်က အမှတ်က ပိုစိတ်ချရပါတယ်။',
  zh:'可选帮助。可以问型号、某条信息，或见面检查什么。上面的分数更可靠——我看不到手机本身。',
};
function addMsg(kind, text) {
  const d = document.createElement('div');
  d.className = 'msg ' + kind; d.textContent = text;
  log.appendChild(d); log.scrollTop = log.scrollHeight;
  return d;
}
/* Ko Phone is secondary: no floating button, two quiet entry points, and the
   panel behaves like a dialog — Escape closes it and focus goes back where it
   came from. */
const fabFoot = document.getElementById('fabFoot');
let chatReturnFocus = null;

function openChat(from) {
  chatReturnFocus = from || null;
  chat.hidden = false;
  document.getElementById('chatInput').focus();
}
function closeChat() {
  if (chat.hidden) return;
  chat.hidden = true;
  if (chatReturnFocus && chatReturnFocus.isConnected) chatReturnFocus.focus();
}

fab.addEventListener('click', () => openChat(fab));
fabFoot?.addEventListener('click', () => openChat(fabFoot));
document.getElementById('chatX').addEventListener('click', closeChat);

// Escape anywhere closes the panel — expected of anything that looks like a dialog.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !chat.hidden) closeChat();
});

document.getElementById('chatForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  addMsg('user', text);
  history.push({ role:'user', content:text });
  const bubble = addMsg('bot', '…');

  try {
    const r = await fetch('/api/chat', {
      method:'POST', headers:{ 'content-type':'application/json' },
      body: JSON.stringify({ messages: history.slice(-8), lang: state.lang }),
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      bubble.className = 'msg err';
      bubble.textContent = j.message || 'The assistant is unavailable. The listings and risk scores still work.';
      return;
    }
    // stream
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let acc = '';
    bubble.textContent = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      acc += dec.decode(value, { stream:true });
      bubble.textContent = acc;
      log.scrollTop = log.scrollHeight;
    }
    history.push({ role:'assistant', content: acc });
  } catch {
    bubble.className = 'msg err';
    bubble.textContent = 'No connection to the assistant. Check the IMEI yourself and meet in public.';
  }
});

/* --------------------------------------------------------------- language */
const ORDER = ['en', 'my', 'zh'];                       // one source of truth
const HINT  = { en:'မြန်မာ', my:'中文', zh:'English' };  // label = what you get next

function setLang(lang) {
  if (!ORDER.includes(lang)) lang = 'en';               // never land on undefined
  state.lang = lang;
  applyLang();
  const btn = document.getElementById('langBtn');
  btn.textContent = HINT[lang];
  // The accessible name must contain the visible word, or someone driving the
  // page by voice cannot say what they see (WCAG 2.5.3).
  btn.setAttribute('aria-label', `Switch to ${HINT[lang]}`);
  btn.dataset.lang = lang;                              // observable for tests
}

document.getElementById('langBtn').addEventListener('click', () => {
  const i = ORDER.indexOf(state.lang);
  setLang(ORDER[(i + 1) % ORDER.length]);
});

/* ---------------------------------------------------------------- startup
   setLang('en') runs the whole paint path once, so the button label, the
   accessible name and every data-k string are established before any click.
   Booting without it left the language button with no aria-label and no
   dataset.lang until the first press. */
captureEnglish();
setLang('en');
loadListings();
resetChat();
