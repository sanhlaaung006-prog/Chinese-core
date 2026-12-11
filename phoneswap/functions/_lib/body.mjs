// Read a JSON body with a size ceiling.
//
// `await request.json()` on an unbounded body is a denial-of-service vector: the
// platform buffers whatever arrives before your code sees a byte, and then the
// parse allocates it all again. Three routes here accept POSTs, so the check is
// shared rather than written three times.
//
// Returns { body } on success, { error } with a status on failure. Never throws.

export const MAX_BODY = 512_000;

export async function readJson(request, limit = MAX_BODY) {
  // Cheap rejection first: trust the declared length when it is present.
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > limit) return { error: 'body_too_large', status: 413 };

  let text;
  try {
    text = await request.text();
  } catch {
    return { error: 'body_unreadable', status: 400 };
  }
  // The header lies often enough that the real size is checked too.
  if (text.length > limit) return { error: 'body_too_large', status: 413 };

  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return { error: 'bad_json', status: 400 };
  }
  // Only an object is a valid body. A JSON null, an array or a bare number have
  // no fields, and reading a property off null is how one crash started.
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return { error: 'bad_json', status: 400 };

  return { body: value };
}
