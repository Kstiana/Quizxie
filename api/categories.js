import { json, fail, sameOrigin } from './_lib/guard.js';
import { quizbase, relay } from './_lib/upstream.js';

export async function GET(req) {
  if (!sameOrigin(req)) return fail(403, 'Forbidden');
  const lang = new URL(req.url).searchParams.get('lang') === 'pl' ? 'pl' : 'en';
  const r = await quizbase('/categories', [['lang', lang]]);
  if (r.error) return relay(r, fail);
  if (!Array.isArray(r.body?.data)) return fail(502, 'The question source sent something unexpected.');
  const data = r.body.data.map(c => ({ slug: c?.slug, name: c?.name })).filter(c => typeof c.slug === 'string' && typeof c.name === 'string');
  return json({ data }, 200, { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' });
}
