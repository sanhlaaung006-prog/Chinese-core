// Zawgyi and Burglish normalisation.
//
// The bug this suite exists for: an early detector treated U+103C as a Zawgyi
// marker, but U+103C is ya-pin in ordinary Unicode Burmese (ပြ). Valid text was
// rewritten into nonsense, and then failed to match its own scam keywords. So the
// most important assertion here is the boring one: valid Unicode comes out byte
// for byte unchanged.
import { normalize, fold, isZawgyi, zawgyiToUnicode,
  myanmarDigitsToAscii } from '../src/support/normalize.mjs';

let pass = 0;
const fails = [];
const ok = (n, c, d = '') => {
  if (c) pass++;
  else { fails.push(n); console.log(`  FAIL  ${n}  ${d}`); }
};
const eq = (n, a, b) => ok(n, a === b, `got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

console.log('normalisation');

/* -------------------------------------- valid Unicode must survive untouched */
const UNICODE_SAMPLES = [
  'ငွေလွှဲပြီးပါပြီ',
  'အပ်ငွေ လိုတယ်',
  'ဖုန်းအဟောင်း ဝယ်ရင် စစ်ပါ',
  'ဘယ်လောက်လဲ',
  'ပြောပါ',
  'ကျေးဇူးတင်ပါတယ်',
  'မင်္ဂလာပါ',
  'ရှိလား',
  'ရောင်းမယ်',
  'စစ်ဆေးပြီးပါ',
  'ပို့ခ ဘယ်လောက်',
  'ကင်မရာ နှင့် ဘက်ထရီ',
];
for (const t of UNICODE_SAMPLES) {
  eq(`unicode unchanged: ${t.slice(0, 14)}`, normalize(t), t);
  ok(`unicode not flagged as Zawgyi: ${t.slice(0, 14)}`, !isZawgyi(t));
}

/* ------------------------------------------------ Zawgyi is detected */
const ZAWGYI_SAMPLES = ['ေဖြးသည္', 'ဖုန္းေရာင္းမယ္'];
for (const t of ZAWGYI_SAMPLES) ok(`zawgyi detected: ${t.slice(0, 10)}`, isZawgyi(t));
ok('zawgyi conversion changes the text', zawgyiToUnicode('ေဖြးသည္') !== 'ေဖြးသည္');
// The converter is lossy on purpose: Zawgyi killer marks carry tone information
// that Unicode stores differently, and this function exists so keyword matching
// does not miss a message, not so the text can be shown to a person. What it
// must guarantee is that the output is no longer Zawgyi, because that decides
// whether the rest of the pipeline treats it correctly.
for (const z of ZAWGYI_SAMPLES)
  ok(`conversion leaves no Zawgyi markers: ${z.slice(0, 10)}`,
    !isZawgyi(zawgyiToUnicode(z)), zawgyiToUnicode(z));
// the killer mark before a vowel sign is the structural giveaway
ok('virama before a tone mark is Zawgyi', isZawgyi('ကားသည္'));
ok('virama before a consonant is correct Unicode (Pali)', !isZawgyi('မင်္ဂလာပါ'));

/* --------------------------------------------- Burglish is converted */
const BURGLISH = {
  'phoun sei be lauk le': 'ဖုန်း',
  'kyay zu tin ba deh': 'ကျေးဇူး',
  'mingalar par': 'မင်္ဂလာ',
  'shi la': 'ရှိ',
  'be lauk le': 'ဘယ်လောက်',
};
for (const [latin, expectedBurmese] of Object.entries(BURGLISH)) {
  const out = normalize(latin);
  ok(`burglish converted: ${latin}`, out.includes(expectedBurmese), out);
  ok(`burglish result is Burmese script: ${latin}`, /[\u1000-\u109F]/.test(out));
}

/* --------------------- and English is NOT converted (the regression) */
const ENGLISH = [
  'do you have a phone for 500000',
  'I want a refund',
  'how much is delivery',
  'I already paid by KBZPay',
  'the battery health is low',
];
for (const t of ENGLISH) {
  eq(`english survives: ${t.slice(0, 18)}`, normalize(t), t);
  ok(`english stays latin: ${t.slice(0, 18)}`, !/[\u1000-\u109F]/.test(normalize(t)));
}
// "phone" specifically: it used to be in the Burglish map, which turned every
// English question into a Burmese one and flipped the reply language.
eq('"phone" is not transliterated', normalize('a phone'), 'a phone');

/* ------------------------------------------------------- noise stripping */
eq('zero-width space removed', normalize('ဖုန်း\u200Bဈေး'), 'ဖုန်းဈေး');
eq('BOM removed', normalize('\uFEFFhello'), 'hello');
eq('full-width digits folded', normalize('３０００００'), '300000');
eq('curly quotes folded', normalize('it\u2019s'), "it's");
eq('whitespace collapsed', normalize('a   b\n\nc'), 'a b c');
eq('myanmar digits to ascii', myanmarDigitsToAscii('၃၀၀၀၀၀'), '300000');
eq('mixed digits', myanmarDigitsToAscii('၃00'), '300');

/* --------------------------------------------------------------- safety */
eq('null becomes empty', normalize(null), '');
eq('undefined becomes empty', normalize(undefined), '');
eq('a number becomes its string', normalize(300000), '300000');
eq('an object becomes its string', normalize({}), '[object Object]');
eq('idempotent', normalize(normalize('phoun sei')), normalize('phoun sei'));
eq('fold lowercases latin', fold('HELLO'), 'hello');
eq('fold keeps Burmese', fold('ဖုန်း'), 'ဖုန်း');
// folding must not corrupt Burmese either
for (const t of UNICODE_SAMPLES) eq(`fold preserves: ${t.slice(0, 12)}`, fold(t), t);

console.log(`\n${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
