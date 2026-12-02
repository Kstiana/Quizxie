import { fetchQuestions } from './api.js';
import { putMany, getMeta, setMeta } from './store.js';

export const TIERS = {
  easy: { label: 'Easy', levels: ['trivial', 'easy'] },
  medium: { label: 'Medium', levels: ['medium'] },
  hard: { label: 'Hard', levels: ['hard', 'expert'] }
};

export const PAGE_SIZE = 100;
export const PULL_LIMIT = 300;
const PACE_MS = 700;

const tierOf = d => Object.keys(TIERS).find(t => TIERS[t].levels.includes(d));
const text = v => typeof v === 'string' && v.trim() ? v.trim() : null;

const sleep = (ms, signal) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('Aborted', 'AbortError')); }, { once: true });
});

export function normalise(q) {
  const id = text(q?.id);
  const question = text(q?.text);
  const answer = text(q?.correctAnswer);
  const tier = tierOf(q?.difficulty);
  const cat = text(q?.category?.slug);
  if (!id || !question || !answer || !tier || !cat) return null;
  return {
    id, bucket: cat + '|' + tier, cat, tier,
    difficulty: q.difficulty,
    type: q.type,
    text: question,
    answer,
    wrong: Array.isArray(q.incorrectAnswers) ? q.incorrectAnswers.map(text).filter(Boolean) : [],
    explanation: text(q.explanation),
    tags: Array.isArray(q.tags) ? q.tags.map(t => text(t?.label)).filter(Boolean) : [],
    attribution: q.attribution ?? null,
    updatedAt: q.updatedAt ?? null
  };
}

// One page, patiently: if the shared quota is busy we wait out Retry-After instead of failing the whole download.
async function page(params, signal) {
  for (let tries = 0; ; tries++) {
    try { return await fetchQuestions(params, signal); }
    catch (e) {
      if (e.status === 429 && tries < 2) { await sleep(Math.max(2, e.retryAfter || 4) * 1000, signal); continue; }
      throw e;
    }
  }
}

export async function pull({ cat, tier, signal, onProgress }) {
  let fetched = 0;
  let saved = 0;
  for (const level of TIERS[tier].levels) {
    const key = `cursor:${cat}:${level}`;
    const state = (await getMeta(key)) || {};
    if (state.done) continue;
    let cursor = state.cursor;
    while (fetched < PULL_LIMIT) {
      const res = await page({ category: cat, difficulty: level, cursor, limit: PAGE_SIZE, quality: 'high', exclude_source: 'entityq', lang: 'en' }, signal);
      const data = res.data || [];
      const rows = data.map(normalise).filter(Boolean);
      await putMany(rows);
      saved += rows.length;
      fetched += data.length;
      cursor = data.at(-1)?.id ?? cursor;
      const more = Boolean(res.more) && data.length > 0;
      await setMeta(key, { cursor, done: !more });
      onProgress?.(saved);
      if (!more) break;
      await sleep(PACE_MS, signal);
    }
  }
  return saved;
}

// Validates rows coming from an imported file.
export function sane(r) {
  const id = text(r?.id);
  const question = text(r?.text);
  const answer = text(r?.answer);
  const cat = text(r?.cat);
  if (!id || !question || !answer || !cat || !TIERS[r.tier]) return null;
  const a = r.attribution && typeof r.attribution === 'object' ? r.attribution : null;
  return {
    id, bucket: cat + '|' + r.tier, cat, tier: r.tier,
    difficulty: text(r.difficulty) || r.tier,
    type: text(r.type) || 'multiple',
    text: question,
    answer,
    wrong: Array.isArray(r.wrong) ? r.wrong.map(text).filter(Boolean) : [],
    explanation: text(r.explanation),
    tags: Array.isArray(r.tags) ? r.tags.map(text).filter(Boolean) : [],
    attribution: a ? { author: text(a.author), source: text(a.source), license: text(a.license), licenseUrl: text(a.licenseUrl), url: text(a.url), modifications: Array.isArray(a.modifications) ? a.modifications.map(text).filter(Boolean) : [] } : null,
    updatedAt: text(r.updatedAt),
    ai: r.ai === true
  };
}
