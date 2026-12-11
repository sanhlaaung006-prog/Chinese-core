// Text normalisation for Myanmar input.
//
// Three problems, all of them daily reality on a Mandalay marketplace:
//
// 1. Zawgyi. Roughly a third of Myanmar users still type on a Zawgyi keyboard,
//    and the bytes look like Burmese but sort and search as garbage. Keyword
//    matching against Unicode text silently misses every one of them.
// 2. Burglish. "phoun" for ဖုန်း, "kyay zu tin ba deh" for ကျေးဇူးတင်ပါတယ်.
//    Latin letters, no spaces, everyone spells it differently.
// 3. Width and punctuation noise: full-width digits, zero-width spaces, curly
//    quotes and the Myanmar section sign, which all break naive `includes()`.
//
// Everything here is pure and synchronous, so it can run on every message.

// Zawgyi and Unicode share most code points; the differences are systematic.
// A full converter is a large table. These cover the sequences that decide
// whether text is Zawgyi rather than which syllable it is.
const ZAWGYI_MARKERS = /[\u1039\u103A\u103B\u103C\u103D\u103E\u102B\u102C\u1031\u1036\u1037\u1038]/;
const UNICODE_MARKERS = /[\u1031\u103A\u1039]/;

// Zawgyi stores the medials and vowels in a different order and range. The
// mapping below is the high-value subset: the characters that change the
// meaning of a scam keyword.
/** @type {Array<[RegExp,string]>} */
const ZAWGYI_MAP = [
  // digits
  [/\u1040/g, '၀'],
  // ေ (U+1031) placement: Zawgyi puts it before the consonant, Unicode after
  // handled by the reorder pass below
  // ြ  (U+103C) -> ျ (U+103B) ra-hswe vs ya-pin
  [/\u103C/g, '\u103B'],
  // ွ (U+103D) -> ဝ (U+103D) medial wa, same code point, spacing differs
  // ှ (U+103E) -> ဟ (U+103E)
  // Zawgyi ဳ (U+1033) -> Unicode ဲ (U+1032)
  [/\u1033/g, '\u1032'],
  // Zawgyi ဴ (U+1034) -> Unicode ို (U+102D U+102F)
  [/\u1034/g, '\u102D\u102F'],
  // Zawgyi ံ (U+1036) stays; Zawgyi ါ (U+102B) long gyi
  // Zawgyi ဂဲ -> Unicode ဂယ်
  [/ဲ/g, '\u1032'],
];

/**
 * Is this Zawgyi rather than Unicode?
 * Heuristic: Zawgyi uses U+1039 (virama) far less, and stacks vowels in a way
 * Unicode never does. This errs toward "probably Zawgyi" only when the text
 * contains Zawgyi-only sequences.
 * @param {string} text
 */
export function isZawgyi(text) {
  const t = String(text || '');
  if (!/[\u1000-\u109F]/.test(t)) return false; // no Myanmar script at all
  // U+1031 (ေ) followed by a consonant is correct Unicode; followed by another
  // vowel sign it is Zawgyi. This is the highest-signal single test.
  if (/\u1031[\u102B-\u1032\u1036-\u1038]/.test(t)) return true;
  // Zawgyi writes ြ as U+103C after the consonant; Unicode uses U+103B.
  if (/\u103C/.test(t)) return true;
  // A stacked consonant in Zawgyi uses U+1039 with a following consonant that
  // Unicode would not stack.
  return ZAWGYI_MARKERS.test(t) && !UNICODE_MARKERS.test(t);
}

/**
 * Best-effort Zawgyi to Unicode. Lossy by design: this is for keyword matching,
 * not for displaying Burmese to a user. Any text shown back to a person comes
 * from the dictionary, never from this function.
 * @param {string} text
 * @returns {string}
 */
export function zawgyiToUnicode(text) {
  let t = String(text || '');
  if (!isZawgyi(t)) return t;
  for (const entry of ZAWGYI_MAP) {
    const [pattern, replacement] = entry;
    if (pattern) t = t.replace(pattern, replacement);
  }
  // Zawgyi puts ေ before the consonant cluster; Unicode puts it after.
  // Match ေ + consonant(+stack) and move the vowel sign after it.
  t = t.replace(/\u1031([\u1000-\u1021](?:\u1039[\u1000-\u1021])?)/g, '$1\u1031');
  // Zawgyi ိ ီ ု ူ ဲ ံ are stored in visual order; Unicode expects logical order.
  t = t.replace(/([\u102D-\u1030\u1032])([\u1036\u1037\u1038])/g, '$2$1');
  return t;
}

// Burglish: how people actually type Burmese with a Latin keyboard.
// Not a transliteration engine — a keyword map for the words that matter in a
// marketplace conversation. Each entry maps a Latin form to Unicode Burmese.
const BURGLISH = /** @type {Record<string,string>} */ ({
  phoun: 'ဖုန်း', phone: 'ဖုန်း', hpone: 'ဖုန်း',
  sei: 'ဆေး', 'set': 'ဆက်',
  'kyay zu tin ba deh': 'ကျေးဇူးတင်ပါတယ်', 'kyayzu': 'ကျေးဇူးတင်',
  'min ga lar par': 'မင်္ဂလာပါ', mingalar: 'မင်္ဂလာ',
  'be lauk le': 'ဘယ်လောက်လဲ', 'belaukle': 'ဘယ်လောက်လဲ',
  'shi la': 'ရှိလား', shila: 'ရှိလား', 'shi de': 'ရှိတယ်',
  'ma shi bu': 'မရှိဘူး', 'mashibu': 'မရှိဘူး',
  'lo ya da': 'လိုချင်', 'lo ba de': 'လိုပါတယ်', 'lode': 'လိုတယ်',
  'gyi de': 'ကြီးတယ်', 'nge de': 'ငယ်တယ်',
  'aung': 'အောင်', 'ko': 'ကို', 'ma': 'မ', 'thu': 'သူ',
  'zay': 'ဈေး', 'sate': 'ဆိုင်',
  'kyi zu': 'ကျည်း', 'ngwe': 'ငွေ', 'pya': 'ပြား',
  'ya de': 'ရတယ်', 'ya ma la': 'ရမလား',
  'pe de': 'ပေးတယ်', 'pe ba de': 'ပေးပါတယ်',
  'ma pe bu': 'မပေးဘူး', 'mapebu': 'မပေးဘူး',
  'lai de': 'လာတယ်', 'lai me': 'လာမယ်',
  'taung': 'တောင်', 'myo': 'မြို့', 'lain': 'လမ်း',
  'htt': '', // filler
});

const BURGLISH_KEYS = Object.keys(BURGLISH)
  .filter((k) => BURGLISH[k])
  .sort((a, b) => b.length - a.length);

/**
 * Replace Burglish words with Burmese. Word-boundary aware for multi-word
 * phrases, plain substring for the single tokens people run together.
 * @param {string} text lowercased Latin text
 * @returns {string}
 */
export function burglishToUnicode(text) {
  let t = String(text || '');
  for (const key of BURGLISH_KEYS) {
    const replacement = BURGLISH[key];
    if (typeof replacement !== 'string' || !replacement) continue;
    if (key.includes(' ')) {
      t = t.replace(new RegExp(`\\b${key.replace(/ /g, '\\s+')}\\b`, 'gi'), replacement);
    } else {
      t = t.replace(new RegExp(`\\b${key}\\b`, 'gi'), replacement);
    }
  }
  return t;
}

// Characters that break naive matching. Zero-width space is what a Zawgyi
// keyboard emits between syllables and is invisible in every editor.
const NOISE = /[\u200B-\u200F\uFEFF\u00AD]/g;

/**
 * The one function everything else calls. Idempotent, pure, never throws.
 * @param {unknown} input
 * @returns {string}
 */
/** @param {unknown} input */
export function normalize(input) {
  let t = String(input ?? '');
  if (!t) return '';
  // Unicode NFKC folds full-width digits and compatibility characters, which is
  // what a phone keypad and a Chinese IME both emit.
  t = t.normalize('NFKC');
  t = t.replace(NOISE, '');
  t = t.replace(/[\u2018\u2019\u201B]/g, "'").replace(/[\u201C\u201D]/g, '"');
  t = t.replace(/[\u0964\u0965]/g, '.'); // devanagari danda, common in copied text
  t = t.replace(/\s+/g, ' ').trim();
  if (isZawgyi(t)) t = zawgyiToUnicode(t);
  // Burglish only applies to text with no Myanmar characters at all, because a
  // mixed message is already half-typed in Burmese and the map would mangle it.
  if (!/[\u1000-\u109F]/.test(t) && /[a-z]/i.test(t)) t = burglishToUnicode(t);
  return t;
}

/**
 * Lowercase and collapse, for keyword comparison. Keeps Myanmar script intact.
 * @param {unknown} input
 */
/** @param {unknown} input */
export function fold(input) {
  return normalize(input).toLowerCase();
}

/** Myanmar digits to ASCII, because a price typed on a Myanmar keypad is unparseable otherwise. */
/** @param {unknown} input */
export function myanmarDigitsToAscii(input) {
  const MY = '၀၁၂၃၄၅၆၇၈၉';
  return String(input ?? '').replace(/[၀-၉]/g, (d) => String(MY.indexOf(d)));
}
