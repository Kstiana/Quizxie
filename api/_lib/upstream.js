const BASE = 'https://quizbase.runriva.com/api/v1';

// Returns { body } or { error: { status, detail, retryAfter } }. Upstream text is never passed through.
export async function quizbase(path, params = []) {
  const key = process.env.QUIZBASE_API_KEY;
  if (!key) return { error: { status: 500, detail: 'The server is missing its QuizBase key.' } };
  const url = new URL(BASE + path);
  for (const [k, v] of params) url.searchParams.set(k, v);
  try {
    const res = await fetch(url, { headers: { 'X-API-Key': key, Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
    if (res.ok) return { body: await res.json() };
    if (res.status === 429) return { error: { status: 429, detail: 'The question source is busy.', retryAfter: Number(res.headers.get('Retry-After')) || 5 } };
    if (res.status === 400 || res.status === 404 || res.status === 422) return { error: { status: 400, detail: 'That request was not understood.' } };
    return { error: { status: 502, detail: 'The question source is unavailable right now.' } };
  } catch {
    return { error: { status: 502, detail: 'The question source did not respond.' } };
  }
}

export const relay = (r, fail) =>
  fail(r.error.status, r.error.detail, r.error.retryAfter ? { 'Retry-After': String(r.error.retryAfter) } : undefined);
