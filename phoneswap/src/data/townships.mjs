// Mandalay townships and delivery fees.
//
// The assistant must never invent a delivery fee. It calls `get_delivery_fee`
// and quotes what comes back, or says the township is not covered. This file is
// the only place a fee is written down.
//
// Fees are one-way, in kyat, for a single handset. A bundle or an order over
// 2,000,000 kyat is quoted by a person, because the courier charges by value.

/** @typedef {{ name:string, mm:string, fee:number, days:string }} Township */

/**
 * @type {Township[]}
 * `fee: 0` means the buyer collects, or the shop delivers free within the city
 * core. `mm` is the Burmese name, Unicode, for the reply.
 */
export const TOWNSHIPS = [
  { name: 'Chan Aye Thar San', mm: 'ချမ်းအေးသာစံ', fee: 3000, days: 'same day' },
  { name: 'Maha Aung Myay', mm: 'မဟာအောင်မြေ', fee: 3000, days: 'same day' },
  { name: 'Aung Myay Thar San', mm: 'အောင်မြေသာစံ', fee: 3000, days: 'same day' },
  { name: 'Pyigyitagon', mm: 'ပြည်ကြီးတံခွန်', fee: 4000, days: 'next day' },
  { name: 'Amarapura', mm: 'အမရပူရ', fee: 5000, days: 'next day' },
  { name: 'Patheingyi', mm: 'ပုသိမ်ကြီး', fee: 6000, days: '1-2 days' },
  { name: 'Pyin Oo Lwin', mm: 'ပြင်ဦးလွင်', fee: 8000, days: '1-2 days' },
  { name: 'Kyaukse', mm: 'ကျောက်ဆည်', fee: 9000, days: '1-2 days' },
  { name: 'Myittha', mm: 'မြစ်သား', fee: 9000, days: '1-2 days' },
  { name: 'Singu', mm: 'စဉ့်ကူး', fee: 11000, days: '2 days' },
  { name: 'Madaya', mm: 'မတ္တရာ', fee: 8000, days: '1-2 days' },
  { name: 'Sagaing', mm: 'စစ်ကိုင်း', fee: 7000, days: '1-2 days' },
];

/** Anything over this goes to a person, because the courier prices by value. */
export const COURIER_VALUE_LIMIT = 2_000_000;

const INDEX = TOWNSHIPS.map((t) => ({ ...t, lower: t.name.toLowerCase() }));

/**
 * Look up a township by English or Burmese name, allowing for the spellings
 * people actually use. Returns null, never a guess.
 * @param {string} query
 */
export function findTownship(query) {
  const q = String(query || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  if (!q) return null;

  const exact = INDEX.find((t) => t.lower === q || t.mm === query);
  if (exact) return exact;

  // Common alternate romanisations. These are the spellings that appear in
  // Mandalay addresses; getting one wrong means quoting the wrong fee.
  const ALIASES = /** @type {Record<string,string>} */ ({
    'chanayetharsan': 'Chan Aye Thar San',
    'chan aye thar zan': 'Chan Aye Thar San',
    'chanaetharzan': 'Chan Aye Thar San',
    'mahaaungmyay': 'Maha Aung Myay',
    'maha aung myae': 'Maha Aung Myay',
    'aungmyaytharsan': 'Aung Myay Thar San',
    'aung myae thar zan': 'Aung Myay Thar San',
    'pyi gyi ta gon': 'Pyigyitagon',
    'pyigyitagun': 'Pyigyitagon',
    'pyigyi tagun': 'Pyigyitagon',
    'amara pura': 'Amarapura',
    'pathein gyi': 'Patheingyi',
    'pyin oo lwin': 'Pyin Oo Lwin',
    'pyinoolwin': 'Pyin Oo Lwin',
    'maymyo': 'Pyin Oo Lwin', // the old colonial name, still used
    'kyauk se': 'Kyaukse',
  });
  const target = ALIASES[q];
  if (target) return INDEX.find((t) => t.name === target) ?? null;

  // Fall back to a prefix match only when it is unambiguous.
  const starts = INDEX.filter((t) => t.lower.startsWith(q) || q.startsWith(t.lower));
  return starts.length === 1 ? starts[0] : null;
}
