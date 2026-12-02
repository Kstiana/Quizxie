import { createHash, timingSafeEqual } from 'node:crypto';

export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }
  });

export const fail = (status, detail, headers) => json({ detail }, status, headers);

// A speed bump, not a wall: browsers always send Sec-Fetch-Site / Origin, scripts usually do not.
export function sameOrigin(req, { strict = false } = {}) {
  const site = req.headers.get('sec-fetch-site');
  if (site) return site === 'same-origin' || site === 'none';
  const origin = req.headers.get('origin');
  if (!origin) return !strict;
  try { return new URL(origin).host === new URL(req.url).host; } catch { return false; }
}

const digest = s => createHash('sha256').update(String(s)).digest();

export function passcodeOk(req) {
  const want = process.env.STUDIO_PASSCODE;
  if (!want) return true;
  return timingSafeEqual(digest(req.headers.get('x-studio-passcode') ?? ''), digest(want));
}

// Best-effort per-instance limiter. The hard cap on spend belongs in the Groq console.
const hits = new Map();
export function limited(req, max = 8, windowMs = 60_000) {
  const ip = (req.headers.get('x-forwarded-for') || 'anon').split(',')[0].trim();
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 500) for (const [k, v] of hits) if (!v.some(t => now - t < windowMs)) hits.delete(k);
  return recent.length > max;
}
