// Anti-fraud risk engine — deterministic, explainable, no black box.
// Shared by the browser (instant feedback) and the Worker (authoritative score).
// Every signal returns a reason a human can read, because a score nobody can
// explain is a score nobody will trust or appeal.

export const BANDS = [
  { max: 24, id: 'low',      label: 'Low risk',      mm: 'အန္တရာယ် နည်း' },
  { max: 49, id: 'caution',  label: 'Check first',   mm: 'သေချာအောင် စစ်ပါ' },
  { max: 74, id: 'high',     label: 'High risk',     mm: 'အန္တရာယ် များ' },
  { max: 100,id: 'blocked',  label: 'Do not proceed',mm: 'မလုပ်ပါနဲ့' },
];

export const bandOf = score => BANDS.find(b => score <= b.max) ?? BANDS[BANDS.length - 1];

// Rough used-handset medians in kyat, Mandalay, for the models a seller is most
// likely to type. Deliberately broad buckets: this is a tripwire, not an appraisal.
// It lives here so the browser and the Worker compare against the same number —
// a price check that only runs after publishing is useless to the seller.
export const GUIDES = {
  'iphone 15': 1450000, 'iphone 14': 1150000, 'iphone 13': 900000, 'iphone 12': 720000,
  'iphone 11': 520000, 'iphone xr': 340000, 'iphone se': 300000, 'iphone 8': 220000,
  'galaxy s23': 950000, 'galaxy s22': 720000, 'galaxy s21': 520000, 'galaxy s20': 380000,
  'galaxy a54': 620000, 'galaxy a34': 480000, 'galaxy a14': 300000, 'galaxy note 20': 500000,
  'redmi note 12': 330000, 'redmi note 11': 295000, 'redmi note 10': 240000,
  'redmi 10': 200000, 'redmi 12': 280000, 'poco x5': 380000, 'poco m5': 260000,
  'oppo a78': 340000, 'oppo a58': 280000, 'oppo reno 8': 480000,
  'vivo y36': 330000, 'vivo y27': 250000, 'realme c55': 280000,
  'huawei nova 11': 420000, 'infinix hot 30': 210000, 'tecno spark 10': 190000,
};

// Longest match first so "galaxy s20" cannot be shadowed by a shorter key.
const GUIDE_KEYS = Object.keys(GUIDES).sort((a, b) => b.length - a.length);

/** Typical asking price for a model name, or 0 when we have no data. */
export function guideFor(model) {
  const m = String(model || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!m) return 0;
  const hit = GUIDE_KEYS.find((k) => m.includes(k));
  return hit ? GUIDES[hit] : 0;
}

// --- helpers ----------------------------------------------------------------

// IMEI is 15 digits and its last digit is a Luhn check digit. Real algorithm:
// a fake IMEI is the single most common tell on a stolen handset.
export function luhn(digits) {
  let sum = 0, dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d; dbl = !dbl;
  }
  return sum % 10 === 0;
}

export const imeiValid = s => {
  const d = String(s || '').replace(/\D/g, '');
  return d.length === 15 && luhn(d);
};

// Scam listings lean on urgency and on moving the money before the meeting.
// Burmese and English both, because a scammer picks whichever the buyer reads.
const PRESSURE = [
  'urgent','asap','today only','must go','quick sale','last price now',
  'အမြန်','ဒီနေ့ပဲ','ချက်ချင်း','လျင်မြန်','ဈေးလျှော့ပြီး ရောင်း',
];
const ADVANCE = [
  'deposit first','pay first','advance payment','bank transfer only','kbzpay first',
  'wave first','half payment','prepaid courier','booking fee',
  // colloquial phrasings a real seller/scammer actually types
  'pay deposit','deposit by','deposit via','transfer first','kpay first',
  'pay before','money first','send money first','payment upfront','upfront payment',
  'အပ်ငွေ','ကြိုတင်ငွေ','ငွေကြိုလွှဲ','ကြိုပြီးလွှဲ','ကြိုတင်ပေးငွေ',
];
const NO_MEET = [
  'courier only','delivery only','cannot meet','overseas','abroad','no inspection',
  'ပို့ဆောင်ရုံ','မတွေ့နိုင်','လာမကြည့်ရ','ပြည်ပ','ဆိုင်မရှိ',
];

const has = (text, list) => list.filter(k => text.includes(k));

// --- the engine -------------------------------------------------------------

/**
 * @param {object} listing  { price, guideMedian, imei, phone, accountAgeDays, description, photosOriginal, meetupOk }
 * @param {object} ctx      { knownPhones:Set|string[], knownImeis:Set|string[], blockedPhones:string[] }
 * @returns {{ score:number, band:object, signals:Array }}
 */
export function assess(listing, ctx = {}) {
  const text = String(listing.description || '').toLowerCase();
  const sig = [];
  const add = (id, label, weight, detail) => sig.push({ id, label, weight, detail });

  // 1. Price far under the guide. The oldest scam there is, and still the most effective.
  const price = Number(listing.price) || 0;
  const median = Number(listing.guideMedian) || 0;
  if (price > 0 && median > 0) {
    const ratio = price / median;
    if (ratio < 0.55) add('price_low', 'Price far below guide', 35,
      `${Math.round(ratio * 100)}% of the typical price for this model`);
    else if (ratio < 0.75) add('price_lowish', 'Price below guide', 16,
      `${Math.round(ratio * 100)}% of the typical price for this model`);
  }

  // 2. Money before the meeting. Nobody legitimate needs this.
  // The pattern that matters: money moving before a meeting, in whatever words.
  const money = /(pay|deposit|transfer|kpay|kbzpay|wave ?money|cb pay)/;
  const early = /(before|first|upfront|in advance| ahead)/;
  const meeting = /(meet|meeting|see it|inspect|view it)/;
  const moneyFirst = money.test(text) && early.test(text) && meeting.test(text) ? ['money before meeting'] : [];
  const adv = [...new Set([...has(text, ADVANCE), ...moneyFirst])];
  if (adv.length) add('advance', 'Asks for money before meeting', 30,
    `mentions ${adv.slice(0, 3).join(', ')}`);

  // 3. Refuses an in-person inspection.
  const nm = has(text, NO_MEET);
  if (nm.length) add('no_meet', 'Refuses in-person inspection', 22,
    `mentions ${nm.slice(0, 3).join(', ')}`);

  // 4. Urgency. Weak alone, strong next to a low price — that combination is the tell.
  const pr = has(text, PRESSURE);
  if (pr.length) add('pressure', 'Urgency pressure', price && median && price / median < 0.8 ? 12 : 5,
    `mentions ${pr.slice(0, 3).join(', ')}`);

  // 5. IMEI — missing means unverifiable, malformed means fabricated.
  const imei = String(listing.imei || '').replace(/\D/g, '');
  if (!imei) add('imei_missing', 'No IMEI given', 10, 'buyer cannot check whether the handset is stolen');
  else if (!imeiValid(imei)) add('imei_bad', 'IMEI fails its check digit', 24,
    'a real IMEI is 15 digits and must pass the Luhn check; this one does not');

  // 6. Repeat offender numbers.
  const blocked = (ctx.blockedPhones || []).map(String);
  if (listing.phone && blocked.includes(String(listing.phone)))
    add('blocked_phone', 'Number is on the report list', 40,
      'this number has been reported by other users');

  // 7. Same IMEI listed twice — one of the two is not the seller's phone.
  const knownImeis = (ctx.knownImeis || []).map(String);
  if (imei && knownImeis.includes(imei))
    add('dupe_imei', 'IMEI already listed', 25, 'the same handset is advertised more than once');

  // 8. Account age. A one-day-old account selling a 900,000 phone is a question.
  const age = Number(listing.accountAgeDays);
  if (Number.isFinite(age) && age < 3 && price >= 300000)
    add('new_account', 'New account selling an expensive item', 12,
      `account is ${age} day(s) old`);

  // 9. Stock photos. Not fraud by itself, but it means nobody has seen the real phone.
  if (listing.photosOriginal === false)
    add('stock_photos', 'Photos are not originals', 8,
      'you cannot tell what you are actually buying');

  // 10. Seller will not meet in public — different from "cannot meet": this is a choice.
  if (listing.meetupOk === false)
    add('no_public', 'Will not meet in a public place', 14, 'a public meetup is the basic protection');

  const score = Math.min(100, sig.reduce((n, s) => n + s.weight, 0));
  return { score, band: bandOf(score), signals: sig.sort((a, b) => b.weight - a.weight) };
}

// Some signals are not a score, they are a refusal. A listing that asks for money
// before an inspection is never published, and neither is a number on the report
// list. Kept here so the dev server and the Worker cannot drift apart, and so the
// refusal the seller is shown matches the signal that actually fired.
export const HARD_STOPS = {
  advance: 'This listing asks for money before an in-person inspection, which our rules do not allow.',
  blocked_phone:
    'This phone number is linked to listings other buyers have reported. New listings from it are not accepted until our team reviews it.',
};

export function hardStopOf(signals = []) {
  const hit = signals.find((s) => HARD_STOPS[s.id]);
  return hit ? { id: hit.id, reason: HARD_STOPS[hit.id] } : null;
}

// A price guide with no data should not silently pass everything. It says so.
// Called by the live score panel and by the Worker, so both say the same thing.
export const guideWarning = (price, median) =>
  (!median || !price) ? 'No guide price for this model — price was not checked.' : null;
