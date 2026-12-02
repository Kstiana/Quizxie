import { json, fail, sameOrigin } from './_lib/guard.js';
import { quizbase, relay } from './_lib/upstream.js';

const ALLOWED = ['cursor', 'limit', 'lang', 'category', 'difficulty', 'type', 'tags', 'tags_any', 'topic', 'topics_any', 'subcategory', 'quality', 'regions', 'source', 'exclude_source', 'license', 'count', 'updated_since'];

export async function GET(req) {
  if (!sameOrigin(req)) return fail(403, 'Forbidden');
  const src = new URL(req.url).searchParams;
  const params = [];
  for (const name of ALLOWED) {
    const v = src.get(name);
    if (v && v.length < 200) params.push([name, v]);
  }
  const at = params.findIndex(([k]) => k === 'limit');
  const limit = String(Math.min(100, Math.max(1, Number(at >= 0 ? params[at][1] : 100) || 100)));
  if (at >= 0) params[at][1] = limit; else params.push(['limit', limit]);

  const r = await quizbase('/questions', params);
  if (r.error) return relay(r, fail);
  if (!Array.isArray(r.body?.data)) return fail(502, 'The question source sent something unexpected.');
  return json({ data: r.body.data, more: Boolean(r.body._links?.next) }, 200, {
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600'
  });
}
