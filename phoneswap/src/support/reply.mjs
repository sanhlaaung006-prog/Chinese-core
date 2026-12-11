// The grounded reply.
//
// This is the whole contract of the support chat, and it fits in one sentence:
// every fact in the reply comes from a tool result in the same turn. If a tool
// did not return a price, the reply has no price. If a tool failed, the reply
// says so instead of filling the gap.
//
// That is why the reply is assembled here, in code, from tool output, rather
// than generated freely by a model. A model can be asked to write the sentence,
// but it is handed the numbers as data after the tools have run. The version
// below writes the sentence directly, which is faster, free, and impossible to
// hallucinate with.
//
// Language: Burmese Unicode or English. Burmese output comes from templates in
// this file, never from a transliteration of user text.

/**
 * @typedef {{ intent:string, forceEscalation:string|null }} Classification
 * @typedef {{ ok:boolean, tools:string[], text:string, data:Record<string,unknown>,
 *   escalated:boolean, error:string|null }} Reply
 */

/** @param {number} n */
const fmt = (n) => Number(n || 0).toLocaleString('en-US');

/** Kyat amounts read better with the unit after the number, in both languages. */
/** @param {number} n */
const kyat = (n) => `${fmt(n)} Ks`;

/* ------------------------------------------------------------------ English */

const EN = {
  results: 'Here is what the shop has listed right now:',
  resultsOne: 'Here is what the shop has listed right now:',
  noStock:
    'Nothing in stock matches that today. I will not guess what is coming in — ask me again later, or tell me a different model.',
  unknownTownship:
    'I do not have a delivery fee for that township, and I will not invent one. I can quote Mandalay city, Pyigyitagon, Amarapura, Patheingyi, Pyin Oo Lwin, Kyaukse and Sagaing.',
  needHuman:
    'A person needs to handle this one. I have passed it on with the details. I cannot resolve disputes, refunds, activation locks or payment claims myself.',
  noBenchmark:
    'I have no price benchmark for that model, so I will not give you a number. Send me the exact model and storage and I will check again.',
  noListing: 'I cannot find that listing. It may have been removed. Give me the model and I will search again.',
  toolFailed:
    'Something on my side failed, so I do not have a reliable answer. I would rather say that than guess.',
};

const MY = {
  results: 'ဆိုင်မှာ လက်ရှိ ရောင်းချနေတာတွေ ဒီမှာပါ။',
  resultsOne: 'ဆိုင်မှာ လက်ရှိ ရောင်းချနေတာတွေ ဒီမှာပါ။',
  noStock: 'ဒီနေ့ ဒါနဲ့ ကိုက်ညီတဲ့ ပစ္စည်း မရှိပါ။ လာမယ့် ပစ္စည်းကို ခန့်မှန်း မပြောပါဘူး။ နောက်မှ ပြန်မေးပါ။',
  unknownTownship:
    'အဲဒီမြို့နယ်အတွက် ပို့ခ ကျွန်တော့်မှာ မရှိပါ၊ ခန့်မှန်း မပြောပါဘူး။ မန္တလေးမြို့၊ ပြည်ကြီးတံခွန်၊ အမရပူရ၊ ပုသိမ်ကြီး၊ ပြင်ဦးလွင်၊ ကျောက်ဆည်၊ စစ်ကိုင်း အတွက် ပြောနိုင်ပါတယ်။',
  needHuman: 'ဒါကို လူတစ်ယောက် ကိုင်တွယ်ရပါမယ်။ အသေးစိတ်နဲ့အတူ လွှဲပေးလိုက်ပါတယ်။ ငွေပြန်အမ်း၊ လိမ်လည်မှု၊ အိုင်ကလော့ ဒါမှမဟုတ် ငွေပေးပြီး ဆိုတာကို ကျွန်တော် ကိုယ်တိုင် ဖြေရှင်း မပေးနိုင်ပါဘူး။',
  noBenchmark: 'အဲဒီမော်ဒယ်အတွက် ဈေးနှုန်း ကိုးကား မရှိပါ၊ ဂဏန်း ခန့်မှန်း မပြောပါဘူး။ မော်ဒယ်နဲ့ သိုလှောင်မှု အတိအကျ ပြောပြပါ။',
  noListing: 'အဲဒီကြော်ငြာကို ရှာမတွေ့ပါ။ ဖြုတ်ထားလိမ့်မယ်။ မော်ဒယ်ကို ပြောပြပါ၊ ပြန်ရှာပေးပါမယ်။',
  toolFailed: 'ကျွန်တော့်ဘက်က အမှား ဖြစ်သွားလို့ ယုံကြည်ရတဲ့ အဖြေ မပေးနိုင်ပါ။ ခန့်မှန်း မပြောပါဘူး။',
};

/* ------------------------------------------------------------------- helpers */

/**
 * @param {Array<{listing_id:string, model:string, storage:string, grade:string, price_mmk:number, township:string}>} items
 * @param {'en'|'my'} lang
 */
function listingLines(items, lang) {
  const L = lang === 'my' ? MY : EN;
  if (!items.length) return L.noStock;
  const head = items.length === 1 ? L.resultsOne : L.results;
  return `${head}\n${items
    .map((i) => {
      const head = `${i.model} ${i.storage} · ${i.grade}`.trim();
      const where = i.township ? ` · ${i.township}` : '';
      return lang === 'my' ? `• ${head} — ${kyat(i.price_mmk)}${where}` : `• ${head} — ${kyat(i.price_mmk)}${where}`;
    })
    .join('\n')}`;
}

/* ------------------------------------------------------------------ the reply */

/**
 * Build a reply from a classified message and the results of the tools that ran.
 * Pure: no I/O, no clock, no model. Everything here is deterministic, which is
 * what makes "never invents a fact" testable.
 *
 * @param {{ text:string, classification:Classification, lang:'en'|'my',
 *   toolResults:Array<{tool:string, ok:boolean, result?:any, error?:string}> }} input
 * @returns {Reply}
 */
export function composeReply(input) {
  const { classification, lang, toolResults } = input;
  const L = lang === 'my' ? MY : EN;
  const byTool = new Map(toolResults.map((r) => [r.tool, r]));
  const data = {};

  // Mandatory escalation outranks everything, including a good answer.
  // Disputes, refunds, activation locks and payment claims are a person's job.
  const esc = byTool.get('escalate_to_human');
  if (classification.forceEscalation) {
    const reason = classification.forceEscalation;
    data.escalation_reason = reason;
    data.escalation = esc?.result ?? null;
    return {
      ok: true,
      tools: toolResults.map((r) => r.tool),
      text: L.needHuman,
      data,
      escalated: true,
      error: null,
    };
  }

  // Any failed tool means an honest partial answer, never a filled-in guess.
  const failure = toolResults.find((r) => !r.ok);
  if (failure) {
    return {
      ok: false,
      tools: toolResults.map((r) => r.tool),
      text: L.toolFailed,
      data: { failed_tool: failure.tool, error: failure.error },
      escalated: false,
      error: failure.error || 'tool_failed',
    };
  }

  switch (classification.intent) {
    case 'browse': {
      const search = byTool.get('search_inventory');
      const items = search?.result?.items ?? [];
      data.count = items.length;
      data.items = items;
      const body = listingLines(items, lang);
      return {
        ok: true,
        tools: ['search_inventory'],
        // An empty result already carries the explanation in `body`. Appending
        // the tool's note as well said the same thing twice.
        text: body,
        data,
        escalated: false,
        error: null,
      };
    }

    case 'price': {
      const trade = byTool.get('estimate_trade_in');
      const search = byTool.get('search_inventory');
      if (trade && !trade.result?.ok) {
        return {
          ok: true,
          tools: ['estimate_trade_in'],
          text: L.noBenchmark,
          data: { assumptions: trade.result?.assumptions ?? [] },
          escalated: false,
          error: null,
        };
      }
      if (trade?.result?.ok) {
        const r = trade.result;
        data.trade_in_low = r.low;
        data.trade_in_high = r.high;
        data.assumptions = r.assumptions;
        const head =
          lang === 'my'
            ? `အဲဒီအခြေအနေအတွက် လဲလှယ်ဈေး ${kyat(r.low)} မှ ${kyat(r.high)} ခန့် ရပါမယ်။`
            : `For that condition, a trade-in is roughly ${kyat(r.low)} to ${kyat(r.high)}.`;
        const caveat =
          lang === 'my'
            ? 'ဒါက ခန့်မှန်း အတိုင်းအတာပါ၊ ဈေးပေးတဲ့ ကမ်းလှမ်းချက် မဟုတ်ပါဘူး။ ဖုန်းကို ကိုင်ပြီးမှ အတည်ပြုနိုင်ပါတယ်။'
            : 'That is a range with assumptions attached, not an offer. The final number needs the phone in hand.';
        return {
          ok: true,
          tools: ['estimate_trade_in'],
          text: `${head}\n${caveat}\n\n${(r.assumptions || []).map((/** @type {string} */ a) => `· ${a}`).join('\n')}`,
          data,
          escalated: false,
          error: null,
        };
      }
      // a plain price question with stock results: quote listed prices only
      const items = search?.result?.items ?? [];
      return {
        ok: true,
        tools: ['search_inventory'],
        text: listingLines(items, lang),
        data: { items },
        escalated: false,
        error: null,
      };
    }

    case 'inspection': {
      const report = byTool.get('get_device_report');
      if (!report?.result) {
        return {
          ok: false,
          tools: ['get_device_report'],
          text: L.noListing,
          data: {},
          escalated: false,
          error: 'no_listing',
        };
      }
      const r = report.result;
      data.report = r;
      const lines = [];
      if (lang === 'my') {
        lines.push(`${r.model} — အခြေအနေ: ${r.status}`);
        if (r.median) lines.push(`ဈေးကွက် အလယ်အလတ် ${kyat(r.median)}`);
        lines.push(
          r.inspection_complete
            ? `စစ်ဆေးမှု ပြီးပါပြီ (${r.inspection_score}/100)။`
            : 'စစ်ဆေးမှု မပြီးသေးပါ၊ အဲဒါကြောင့် အာမခံ မပေးနိုင်ပါဘူး။',
        );
        if (r.inspection_missing?.length) lines.push(`မစစ်ရသေးတာ: ${r.inspection_missing.join(', ')}`);
        if (r.inspection_failed?.length) lines.push(`မအောင်မြင်တာ: ${r.inspection_failed.join(', ')}`);
        lines.push('ကိုယ်တိုင် စစ်ပါ: IMEI ကို *#06# နဲ့ ကိုက်ညီမှု၊ အိုင်ကလော့၊ ဘက်ထရီ ကျန်းမာရေး။');
      } else {
        lines.push(`${r.model} — status: ${r.status}`);
        if (r.median) lines.push(`Market median ${kyat(r.median)}`);
        lines.push(
          r.inspection_complete
            ? `Inspection complete, scoring ${r.inspection_score}/100.`
            : 'The inspection is not complete, so I cannot call this phone checked.',
        );
        if (r.inspection_missing?.length) lines.push(`Not checked yet: ${r.inspection_missing.join(', ')}`);
        if (r.inspection_failed?.length) lines.push(`Failed: ${r.inspection_failed.join(', ')}`);
        lines.push('Check it yourself: *#06# against the box, activation lock, battery health.');
      }
      return {
        ok: true,
        tools: ['get_device_report'],
        text: lines.join('\n'),
        data,
        escalated: false,
        error: null,
      };
    }

    case 'delivery': {
      const fee = byTool.get('get_delivery_fee');
      if (!fee?.result) {
        return {
          ok: false,
          tools: ['get_delivery_fee'],
          text: L.toolFailed,
          data: {},
          escalated: false,
          error: 'no_fee',
        };
      }
      const r = fee.result;
      data.delivery = r;
      if (!r.found) {
        return {
          ok: true,
          tools: ['get_delivery_fee'],
          text: `${lang === 'my' ? MY.unknownTownship : EN.unknownTownship}`,
          data,
          escalated: false,
          error: null,
        };
      }
      if (r.needs_human) {
        return {
          ok: true,
          tools: ['get_delivery_fee'],
          text: `${lang === 'my' ? MY.needHuman : EN.needHuman}\n${r.note}`,
          data,
          escalated: true,
          error: null,
        };
      }
      const text =
        lang === 'my'
          ? `${r.township_mm || r.township} ကို ပို့ခ ${kyat(r.fee_mmk)}၊ ${r.days} အတွင်း ရောက်ပါမယ်။`
          : `Delivery to ${r.township} is ${kyat(r.fee_mmk)}, ${r.days}.`;
      return { ok: true, tools: ['get_delivery_fee'], text, data, escalated: false, error: null };
    }

    default: {
      return {
        ok: true,
        tools: [],
        text:
          lang === 'my'
            ? 'မော်ဒယ်၊ ဈေးနှုန်း၊ စစ်ဆေးမှု ဒါမှမဟုတ် ပို့ခ အကြောင်း မေးပါ။'
            : 'Ask me about a model, a price, an inspection, or delivery to a township.',
        data: {},
        escalated: false,
        error: null,
      };
    }
  }
}
