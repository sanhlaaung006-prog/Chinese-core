// POST /api/chat  { messages:[{role,content}], lang }
// Streams the assistant reply. Workers AI is called with a small, cheap model
// because 10,000 free neurons a day is about 2,000 short answers on granite-micro
// and about 130 on a 70B model. Cheap model, tight prompt, real service.

import { SYSTEM } from '../_lib/persona.mjs';
import { readJson } from '../_lib/body.mjs';

const MODEL = '@cf/ibm-granite/granite-4.0-h-micro';
const MAX_TURNS = 12;       // keep the context small so neurons go further
const MAX_CHARS = 700;      // per message
const DAILY_LIMIT = 40;     // per IP, on top of the platform's neuron ceiling

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (o, s = 200) => new Response(JSON.stringify(o), {
  status: s, headers: { 'content-type': 'application/json', ...cors },
});

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: cors });
}

export async function onRequestPost({ request, env }) {
  const { body, error, status } = await readJson(request);
  if (error) return json({ error }, status);

  // --- validate before spending a single neuron ---
  const msgs = Array.isArray(body.messages) ? body.messages : [];
  if (!msgs.length) return json({ error: 'empty' }, 400);

  const clean = msgs
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-MAX_TURNS)
    .map(m => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  if (!clean.some(m => m.role === 'user')) return json({ error: 'no_user_turn' }, 400);

  // Cheap abuse ceiling per IP so one person cannot burn the day's quota.
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (env.CHAT_KV) {
    const key = `c:${ip}:${new Date().toISOString().slice(0, 10)}`;
    const used = Number(await env.CHAT_KV.get(key)) || 0;
    if (used >= DAILY_LIMIT) {
      return json({ error: 'rate_limited',
        message: 'Daily limit reached. Please come back tomorrow, or contact the seller directly.' }, 429);
    }
    await env.CHAT_KV.put(key, String(used + 1), { expirationTtl: 90000 });
  }

  // --- ask the model ---
  let res;
  try {
    res = await env.AI.run(MODEL, {
      messages: [{ role: 'system', content: SYSTEM }, ...clean],
      max_tokens: 320,
      temperature: 0.4,
      stream: true,
    });
  } catch (e) {
    // Running out of the daily neuron allowance is a normal Tuesday, not a crash.
    const msg = String(e && e.message || e);
    if (/neuron|quota|3036|429/i.test(msg)) {
      return json({ error: 'out_of_ai',
        message: 'The assistant is resting until tomorrow. The listing details and risk score above still work.' }, 503);
    }
    return json({ error: 'ai_failed' }, 502);
  }

  // --- stream it back, and never leak the model's own framing ---
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const enc = new TextEncoder();
  (async () => {
    let buf = '';
    try {
      for await (const chunk of res) {
        buf += new TextDecoder().decode(chunk);
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith('data:')) continue;
          const data = t.slice(5).trim();
          if (!data || data === '[DONE]') continue;
          try {
            const j = JSON.parse(data);
            const piece = j.response || j.choices?.[0]?.delta?.content || '';
            if (piece) await writer.write(enc.encode(piece));
          } catch { /* a malformed frame is not worth killing the stream over */ }
        }
      }
    } catch {
      await writer.write(enc.encode('\n\nThe answer stopped early. Please try again.'));
    } finally {
      await writer.close();
    }
  })();

  return new Response(readable, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      ...cors,
    },
  });
}
