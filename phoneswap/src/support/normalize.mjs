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

// Zawgyi and Unicode share almost every code point, which is why detecting the
// encoding from a short string is genuinely hard. The trap that caught this code
// once: U+103C is ya-pin in Unicode (ပြ) and ra-hswe in Zawgyi (ြပ). Burmese
// words are full of ပြ, so treating U+103C as a Zawgyi marker silently mangles
// ordinary Unicode text — including the word ငွေလွှဲ, which then fails to match
// its own scam keyword.
//
// So the test here is structural, not a character whitelist. Unicode ordering
// rules are strict; Zawgyi violates them constantly. Any violation means Zawgyi.
const UNICODE_MARKERS = /[\u1031\u103A\u1039]/;

// Zawgyi -> Unicode, the subset that matters for keyword matching.
//
// Two structural differences do almost all the work:
//   U+1039 in Zawgyi is a "killer" mark that ends a syllable. In Unicode it is a
//         virama that stacks the NEXT consonant, so a Zawgyi killer before a
//         vowel sign or at end of word has no Unicode equivalent and is dropped.
//   U+103C is ra-hswe in Zawgyi but ya-pin in Unicode. Converting Zawgyi to
//         Unicode means turning it into U+103B.
//
// This is applied only to text that tested positive for Zawgyi. Running it on
// Unicode would destroy valid Burmese, which is exactly what an earlier version
// did by testing for U+103C alone.
/** @type {Array<[RegExp,string]>} */
const ZAWGYI_MAP = [
  // A killer mark not followed by a consonant is a syllable terminator: drop it.
  [/\u1039(?![\u1000-\u1021])/g, ''],
  // ra-hswe -> ya-pin, but never on top of a stack mark we just removed.
  [/\u103C/g, '\u103B'],
  // Zawgyi ဳ -> Unicode ဲ
  [/\u1033/g, '\u1032'],
  // Zawgyi ဴ -> Unicode ို
  [/\u1034/g, '\u102D\u102F'],
];

/**
 * Is this Zawgyi rather than Unicode?
 *
 * Detecting the encoding from a short string is genuinely hard: the two share
 * almost every code point. This looks only for structures that Unicode cannot
 * produce, because a false positive is worse than a miss. A false positive
 * rewrites valid Burmese into garbage, which is what happened in the first
 * version of this function: it treated U+103C as a Zawgyi marker, but U+103C is
 * ya-pin in Unicode (ပြ), so words like ပြီး turned into nonsense and then failed
 * to match their own scam keywords.
 *
 * @param {string} text
 */
export function isZawgyi(text) {
  const t = String(text || '');
  if (!/[\u1000-\u109F]/.test(t)) return false; // no Myanmar script at all

  // U+1039 (virama) stacks the consonant that follows it. Zawgyi also uses it as
  // a general killer mark, so it appears before a vowel sign, a tone mark, or at
  // the end of a word. Unicode cannot represent any of those.
  //
  //   ဖုန္  = ... 1014 1039   then nothing   -> Zawgyi
  //   သည္  = ... 100A 1039   then nothing   -> Zawgyi
  //   မင်္ဂလာ = ... 103A 1039 1002          -> Unicode, virama then consonant
  if (/\u1039(?![\u1000-\u1021])/.test(t)) return true;

  // ေ before its consonant. Unicode puts the vowel sign after the cluster;
  // Zawgyi puts it first because the encoding is designed to look right on
  // screen, not to store in order.
  if (/(^|\s)\u1031[\u1000-\u1021]/.test(t)) return true;

  // Two stack marks in a row, or a vowel sign repeated, is not representable.
  if (/\u1039\u1039/.test(t)) return true;
  if (/[\u102B\u102C]{2}/.test(t)) return true;

  return false;
}

/**
 * Best-effort Zawgyi to Unicode. Lossy by design: this exists so keyword
 * matching does not silently miss a Zawgyi message, not so Burmese can be shown
 * back to a person. Any Burmese a user reads comes from the dictionary.
 * @param {string} text
 * @returns {string}
 */
export function zawgyiToUnicode(text) {
  let t = String(text || '');
  if (!isZawgyi(t)) return t; // never touch text that is already Unicode

  for (const entry of ZAWGYI_MAP) {
    const [pattern, replacement] = entry;
    if (pattern) t = t.replace(pattern, replacement);
  }

  // Zawgyi writes ေ before its consonant; Unicode writes it after the cluster.
  t = t.replace(/\u1031([\u1000-\u1021](?:\u1039[\u1000-\u1021])?)/g, '$1\u1031');

  // Zawgyi stores a tone mark after the vowel it modifies; Unicode wants the
  // tone mark last. Only swap pairs that Unicode does not produce itself.
  t = t.replace(/([\u102D\u102E\u102F\u1030\u1032])([\u1036\u1037\u1038])/g, '$2$1');

  return t;
}

// Burglish: how people actually type Burmese with a Latin keyboard.
// Not a transliteration engine — a keyword map for the words that matter in a
// marketplace conversation. Each entry maps a Latin form to Unicode Burmese.
const BURGLISH = /** @type {Record<string,string>} */ ({
  phoun: 'ဖုန်း', hpone: 'ဖုန်း', foun: 'ဖုန်း',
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

// Words that only appear in Burglish, never in English. Two of them in one
// message is a reliable signal; one is not, because "ko" and "ma" are also
// names and abbreviations.
const BURGLISH_ONLY = [
  'phoun', 'hpone', 'kyayzu', 'kyay zu', 'mingalar', 'min ga lar', 'be lauk le',
  'belaukle', 'shi la', 'shila', 'ma shi bu', 'mashibu', 'lo ya da', 'ya ma la',
  'kyay zu tin ba deh', 'zay', 'ngwe', 'lai de', 'lai me', 'pe ba de',
];

/** @param {string} text */
function looksBurglish(text) {
  const t = String(text || '').toLowerCase();
  // Any marker is enough: these words do not exist in English, so one is proof.
  // The earlier threshold of two missed short messages like "shi la", which is
  // the most common message a buyer sends.
  return BURGLISH_ONLY.some((word) => t.includes(word));
}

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
  // Burglish only applies when the text is actually Burglish.
  //
  // The first version ran on any Latin text with no Myanmar characters, which
  // meant an ordinary English question had its words rewritten as Burmese —
  // "phone" became ဖုန်း, the message then tested as Burmese, and the assistant
  // replied in the wrong language. Burglish is distinguished by its vocabulary,
  // not by its alphabet.
  if (!/[\u1000-\u109F]/.test(t) && looksBurglish(t)) t = burglishToUnicode(t);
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
