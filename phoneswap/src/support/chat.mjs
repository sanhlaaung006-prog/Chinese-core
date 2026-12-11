// The grounded support chat, end to end.
//
//    normalize  ->  classify  ->  call tools (allowlisted)  ->  compose
//
// Deliberately not a model call in the hot path. Three reasons:
//
//  1. It cannot invent a fact, because every number in the reply came from a
//     tool result in the same turn. A model here would add a parser, a prompt
//     and a failure mode, and remove a guarantee.
//  2. It costs nothing, which matters on a free tier with a 10,000-neuron day.
//  3. It is testable exactly, in a millisecond, with no network.
//
// A model can be added later to rewrite these sentences into friendlier prose.
// It must never be allowed to add a number that the tools did not return.

import { normalize } from './normalize.mjs';
import { classify } from './intent.mjs';
import { composeReply } from './reply.mjs';
import { createTools } from '../tools/index.mjs';
import { ToolError } from '../tools/validate.mjs';

/**
 * Read a kyat amount from the start of a string.
 *
 * Handles "500000", "500,000", "500 000", "500k", and picks the most plausible
 * reading: a bare number under 1000 followed by k is thousands, and a bare
 * number with neither commas nor a suffix is taken as written.
 *
 * Returns the value and how many characters were consumed, so the caller can
 * remove exactly that much from the text.
 *
 * @param {unknown} text
 * @param {{requireSuffix?:boolean}} [opts]
 * @returns {{ value:number, consumed:number, index:number }|null}
 */
export function readAmount(text, opts = {}) {
  const m = /^\s*([0-9][0-9,\s]{0,12}[0-9]|[0-9])\s*(k|ထောင်)?/i.exec(String(text || ''));
  if (!m) return null;
  const hasSuffix = Boolean(m[2]);
  if (opts.requireSuffix && !hasSuffix) return null;
  const digits = Number(String(m[1]).replace(/[,\s]/g, ''));
  if (!Number.isFinite(digits) || digits <= 0) return null;
  const value = hasSuffix && digits < 1000 ? digits * 1000 : digits;
  if (value < 1000) return null;
  return { value, consumed: m[0].length, index: 0 };
}

/** Detect the reply language. Burmese script wins; otherwise English. */
/** @param {unknown} text */
export function detectLanguage(text) {
  // Normalise first. Burglish has no Burmese codepoints until it is converted,
  // so testing the raw string answered a Burmese message in English.
  const t = normalize(text);
  return /[\u1000-\u109F]/.test(t) ? 'my' : 'en';
}

/**
 * Pull the arguments a message implies. Deliberately narrow: if the message
 * does not say a model, the search has no model filter, and the tool says so.
 * @param {string} text normalised
 * @param {string} intent
 */
/** @param {string} text @param {string} intent */
export function extractArgs(text, intent) {
  const t = String(text || '');
  /** @type {Record<string, any>} */
  const args = {};

  // A budget, written every way people write one:
  //   "under 500000"  "below 300,000"  "500k"  "for 500000"  "300,000 အောက်"
  //
  // Parsed by finding the qualifier, then handing the text after it to a small
  // number reader. One regex over comma-grouped digits with an optional k is
  // where this kept breaking, so the number is parsed explicitly.
  let budgetText = t;
  {
    const QUALIFIER = /(?:under|below|less than|for|around|about|budget|up to|အောက်)\s*(?:ks?|kyat|ကျပ်)?\s*/gi;
    let best = null;
    for (const m of t.matchAll(QUALIFIER)) {
      // "for" is the weakest qualifier; prefer any stronger one earlier in the text.
      if (!best || (/for|around|about/i.test(best[0]) && !/for|around|about/i.test(m[0]))) best = m;
    }
    if (best) {
      const after = t.slice((best.index || 0) + best[0].length);
      const parsed = readAmount(after);
      if (parsed) {
        // "for 500000" is a budget with headroom, not a hard ceiling.
        args.max_price = /\b(?:for|around|about)\b/i.test(best[0])
          ? Math.round(parsed.value * 1.15)
          : parsed.value;
        budgetText = t.replace(t.slice(best.index || 0, (best.index || 0) + best[0].length + parsed.consumed), ' ');
      }
    }
  }

  // "500k" with no qualifier at all.
  if (!args.max_price) {
    const bare = readAmount(t, { requireSuffix: true });
    if (bare) {
      args.max_price = Math.round(bare.value * 1.15);
      budgetText = t.replace(t.slice(bare.index, bare.index + bare.consumed), ' ');
    }
  }

  // Burmese puts the qualifier after the number: "300,000 အောက်" = under 300,000.
  if (!args.max_price) {
    const post = t.match(/([0-9][0-9,\s]{2,12})\s*(?:ကျပ်)?\s*အောက်/);
    if (post) {
      const digits = Number(String(post[1]).replace(/[,\s]/g, ''));
      if (Number.isFinite(digits) && digits >= 1000) {
        args.max_price = digits;
        budgetText = budgetText.replace(post[0], ' ');
      }
    }
  }

  const lower = budgetText.toLowerCase();

  // A model name. Matched against the pricing table, so the search is specific
  // and the assistant never invents a model it has no median for.
  const MODELS = [
    'iphone 15', 'iphone 14', 'iphone 13', 'iphone 12', 'iphone 11', 'iphone xr', 'iphone se', 'iphone 8',
    'galaxy s23', 'galaxy s22', 'galaxy s21', 'galaxy s20', 'galaxy a54', 'galaxy a34', 'galaxy a14',
    'redmi note 12', 'redmi note 11', 'redmi note 10', 'redmi 12', 'redmi 10',
    'poco x5', 'poco m5', 'oppo a78', 'oppo a58', 'oppo reno 8', 'vivo y36', 'vivo y27',
    'realme c55', 'huawei nova 11', 'infinix hot 30', 'tecno spark 10',
  ];
  const model = MODELS.find((m) => lower.includes(m));
  if (model) args.model = model;
  else if (intent === 'browse' || intent === 'other' || intent === 'price') {
    // An unknown model must not become an empty query, which returns the whole
    // catalogue. Take the noun after "have"/"for" so "do you have nokia"
    // searches for nokia and honestly returns nothing.
    // The noun can follow many verbs ("do you have nokia", "how much is a
    // nokia worth", "price of nokia"). Rather than enumerate the verbs and miss
    // one — which returned the whole catalogue for "how much is a nokia 3310
    // worth" — collect a candidate token and let the search decide. A nonsense
    // query returns nothing, which is the honest answer; an empty query returns
    // everything, which is the wrong answer.
    const GENERIC = /^(?:any|anything|anyone|some|something|someone|a|an|the|phone|phones|handset|handsets|mobile|mobiles|stock|listings?|price|prices|how|much|is|are|worth|cost|kyat|mmk|deliver|delivery|fee|battery|health|please|thanks|hello|hi|do|you|have|for|me|to|today|now|new|used|cheap|good|best)\b/;
    const candidates = [
      ...lower.matchAll(/(?:have|for|stock|sell|want|is|of|the)\s+([a-z][a-z0-9]{2,20}(?:\s+[a-z0-9]{1,12})?)/g),
      ...lower.matchAll(/\b([a-z]{3,12})\s+(?:[a-z0-9]{2,12}\s+)?(?:worth|price|cost)\b/g),
    ];
    for (const c of candidates) {
      const word = c[1]?.trim();
      if (word && !GENERIC.test(word)) { args.query = word; break; }
    }
    // Last resort: the first non-generic token that is not a number or a known
    // filler word. Still a query, still allowed to match nothing.
    if (!args.query) {
      const tokens = lower.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !GENERIC.test(w) && !/^\d+$/.test(w));
      const skip = new Set([
        'iphone', 'galaxy', 'want', 'know', 'tell', 'what', 'which', 'would', 'should',
        'could', 'buy', 'buying', 'looking', 'need', 'got', 'get', 'selling', 'sell',
        'available', 'stock', 'show', 'see', 'find', 'your', 'you', 'has', 'had',
      ]);
      const pick = tokens.find((w) => !skip.has(w));
      if (pick) args.query = pick;
    }
  }

  // Storage: "128", "128gb", "256 gb". Only meaningful next to a model.
  const storage = t.match(/\b(64|128|256|512)\s*(?:gb)?\b/i);
  if (storage && (args.model || intent === 'price')) args.storage = `${storage[1]}GB`;

  // A township, only from the known list — an unknown one is not a fee.
  const TOWNS = [
    'chan aye thar san', 'maha aung myay', 'aung myay thar san', 'pyigyitagon', 'pyigyitagun',
    'amarapura', 'patheingyi', 'pyin oo lwin', 'kyaukse', 'myittha', 'madaya', 'sagaing', 'mandalay',
  ];
  const town = TOWNS.find((x) => lower.includes(x));
  if (town) args.township = town;

  return args;
}

/**
 * @param {object} deps
 * @param {any} deps.store
 * @param {string} deps.sessionId
 * @param {string} [deps.lang] force a reply language
 * @param {(e:any)=>void} [deps.audit]
 * @param {()=>number} [deps.now]
 */
export function createSupportChat({ store, sessionId, lang, audit, now }) {
  const tools = createTools({ store, audit, now });

  /**
   * @param {string} rawText
   * @param {{ conversationId?:string, listingId?:string }} [opts]
   */
  const respond = async (rawText, opts = {}) => {
    const text = normalize(rawText);
    const replyLang = /** @type {'en'|'my'} */ (lang || detectLanguage(text));
    const classification = classify(text);
    const args = extractArgs(text, classification.intent);
    const conversationId = String(opts.conversationId || sessionId);
    const session = { sessionId, intent: classification.intent };

    /** @type {Array<{tool:string, ok:boolean, result?:any, error?:string}>} */
    const results = [];

    /** @param {any} tool @param {any} toolArgs */
    const run = async (tool, toolArgs) => {
      try {
        const result = await /** @type {any} */ (tools)[tool](session, toolArgs);
        results.push({ tool, ok: true, result });
        return result;
      } catch (e) {
        const err = /** @type {ToolError} */ (e);
        results.push({ tool, ok: false, error: err.code || 'unknown' });
        return null;
      }
    };

    // Escalation is mandatory and runs first, so it cannot be skipped by a tool
    // failure in the happy path.
    if (classification.forceEscalation) {
      await run('escalate_to_human', {
        reason: classification.forceEscalation,
        conversation_id: conversationId,
        detail: text.slice(0, 400),
      });
    } else if (classification.intent === 'browse' || classification.intent === 'other') {
      await run('search_inventory', {
        query: args.model || args.query || '',
        township: args.township,
        max_price: args.max_price,
        limit: 6,
      });
    } else if (classification.intent === 'price') {
      if (args.model) {
        await run('estimate_trade_in', {
          model: args.model,
          storage: args.storage,
          condition: 'B',
        });
      }
      await run('search_inventory', { query: args.model || args.query || '', max_price: args.max_price, limit: 5 });
    } else if (classification.intent === 'inspection') {
      // The user gives a model name, not an internal id. Resolve it to a real
      // listing first, rather than passing "iphone 12" to a tool that wants an
      // id and then apologising for a lookup that was never going to work.
      let listingId = opts.listingId;
      if (!listingId && args.model) {
        const found = await run('search_inventory', { query: args.model, limit: 1 });
        listingId = found?.items?.[0]?.listing_id;
      }
      if (listingId) await run('get_device_report', { listing_id: String(listingId) });
    } else if (classification.intent === 'delivery') {
      if (args.township) await run('get_delivery_fee', { township: args.township });
      else await run('get_delivery_fee', { township: '' });
    }

    const reply = composeReply({ text, classification, lang: replyLang, toolResults: results });

    return {
      ...reply,
      lang: replyLang,
      intent: classification.intent,
      // The classification is returned so a route can log why a message went to
      // a person without storing the message itself.
      confidence: classification.confidence,
      audit: tools.auditLog(),
    };
  };

  return { respond, tools };
}
