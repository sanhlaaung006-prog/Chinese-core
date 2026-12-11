// The device inspection form.
//
// A buyer hands over real money after this is filled in, so the schema is
// explicit about what "pass" means for each item and which items are mandatory.
// A missing answer is not a pass — that distinction is the whole point of the
// form, and the reason every field defaults to `unknown` rather than `ok`.

/**
 * @typedef {'ok'|'fail'|'unknown'|'na'} CheckResult
 * @typedef {{
 *   id: string, label: string, labelMm: string,
 *   required: boolean,
 *   how: string,
 *   failMeans: string,
 * }} CheckDef
 */

/** @type {CheckDef[]} */
export const CHECKS = [
  {
    id: 'battery',
    label: 'Battery health',
    labelMm: 'ဘက်ထရီ ကျန်းမာရေး',
    required: true,
    how: 'Settings > Battery > Battery Health. Read the percentage, do not accept a screenshot of it.',
    failMeans: 'Under 80% means the battery needs replacing, which costs 60,000-120,000 kyat.',
  },
  {
    id: 'display',
    label: 'Display and True Tone',
    labelMm: 'မျက်နှာပြင် နှင့် True Tone',
    required: true,
    how: 'Open a white image. Look for dead pixels, burn-in and discoloured patches. On iPhone, True Tone must appear in Settings > Display and Brightness when set to automatic.',
    failMeans: 'A replaced screen without True Tone is an aftermarket part. It changes the value and the water resistance.',
  },
  {
    id: 'biometrics',
    label: 'Face ID or fingerprint',
    labelMm: 'Face ID သို့မဟုတ် လက်ဗွေ',
    required: true,
    how: 'Enrol your own face or finger in Settings, then unlock the phone with it. Enrolment is the test, not a glance at the menu.',
    failMeans: 'Biometrics that cannot be enrolled mean the sensor was replaced or the board was worked on.',
  },
  {
    id: 'cameras',
    label: 'Front and rear cameras',
    labelMm: 'ကင်မရာ အနောက်နှင့် အရှေ့',
    required: true,
    how: 'Photograph in the light and in the dark. Check the flash, the front camera, and every rear lens including macro if present.',
    failMeans: 'A dead lens or a phone that only shoots in bright light is a hardware repair waiting to happen.',
  },
  {
    id: 'mic_speaker',
    label: 'Microphone and speaker',
    labelMm: 'မိုက် နှင့် အသံဖွင့်',
    required: true,
    how: 'Record a voice note and play it back. Then call the seller\'s phone from it and listen for distortion in both directions.',
    failMeans: 'A blocked or dead mic after a repair is common and cheap to fix, but only if you know before paying.',
  },
  {
    id: 'sim_esim',
    label: 'SIM and eSIM',
    labelMm: 'ဆင်းမ် နှင့် eSIM',
    required: true,
    how: 'Insert your own SIM and confirm a signal. On an iPhone, Settings > General > About must show the IMEI and, for eSIM models, an EID.',
    failMeans: 'A carrier-locked or eSIM-less handset cannot be used on every network, and a locked phone is often an unpaid device.',
  },
  {
    id: 'icloud_frp',
    label: 'iCloud / FRP activation lock',
    labelMm: 'iCloud / FRP လော့ခ်',
    required: true,
    how: 'Erase the phone with the seller watching, then go through setup. It must reach the home screen without asking for someone else\'s Apple ID or Google account.',
    failMeans: 'An activation-locked phone is a brick. This is also how stolen handsets are laundered, so it is a hard refusal.',
  },
  {
    id: 'imei_match',
    label: '*#06# matches the case',
    labelMm: '*#06# နှင့် ဘူး နှင့် ကိုက်ညီမှု',
    required: true,
    how: 'Dial *#06# and compare every digit with the IMEI on the box, the SIM tray and the receipt. They must be identical, not similar.',
    failMeans: 'A mismatch means the case belongs to a different phone. Fastest single tell on a re-shelled handset.',
  },
];

export const CHECK_IDS = CHECKS.map((c) => c.id);

/**
 * @typedef {Record<string, CheckResult>} InspectionAnswers
 * @typedef {{ complete:boolean, missing:string[], failed:string[], unknown:string[], score:number }} InspectionVerdict
 */

/**
 * Judge an inspection. Score is 0-100 where 100 means every required check
 * passed. Any failed *required* check is a hard fail regardless of the score.
 * @param {InspectionAnswers} answers
 * @returns {InspectionVerdict}
 */
export function judgeInspection(answers = {}) {
  const missing = [];
  const failed = [];
  const unknown = [];
  let passed = 0;
  let requiredCount = 0;

  for (const check of CHECKS) {
    const raw = answers[check.id];
    const value = /** @type {CheckResult} */ (raw || 'unknown');
    if (check.required) requiredCount++;
    if (value === 'ok') {
      passed++;
      continue;
    }
    if (value === 'fail') {
      if (check.required) failed.push(check.id);
      continue;
    }
    // unknown or absent: required checks cannot be signed off on a guess
    if (check.required) {
      if (!(check.id in answers)) missing.push(check.id);
      else unknown.push(check.id);
    }
  }

  const score = requiredCount ? Math.round((passed / requiredCount) * 100) : 0;
  return {
    complete: missing.length === 0 && unknown.length === 0,
    missing,
    failed,
    unknown,
    score,
  };
}

/**
 * Can this inspection move a listing to `listed`?
 * @param {InspectionVerdict} verdict
 * @returns {{ ok:boolean, codes:string[] }}
 */
export function inspectionGate(verdict) {
  const codes = [];
  if (verdict.failed.includes('icloud_frp')) codes.push('icloud_locked');
  if (verdict.failed.includes('imei_match')) codes.push('imei_mismatch');
  if (verdict.failed.length && !codes.length) codes.push('inspection_failed');
  if (!verdict.complete) codes.push('inspection_incomplete');
  return { ok: codes.length === 0, codes };
}
