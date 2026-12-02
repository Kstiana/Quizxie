import { getMeta, setMeta, listMeta } from './store.js';

const key = (slug, tier) => `host:${slug}:${tier}`;

export async function openSession(slug, tier) {
  const s = Object.assign({ players: [], current: null, results: {}, passMark: 50, order: null, rotate: false, stage: 0, at: 0 }, await getMeta(key(slug, tier)));
  return { s, save: () => { s.at = Date.now(); return setMeta(key(slug, tier), s); } };
}

// Marks the current player's answer. Tapping the same mark again takes it back.
export function mark(s, id, ok) {
  if (!s.current) return 'noplayer';
  const prior = s.results[id];
  if (prior && prior.p === s.current && prior.ok === ok) { delete s.results[id]; return 'cleared'; }
  s.results[id] = { p: s.current, ok };
  if (s.rotate && s.players.length > 1) s.current = s.players[(s.players.indexOf(s.current) + 1) % s.players.length];
  return 'set';
}

export const stats = s => s.players.map(p => {
  const mine = Object.values(s.results).filter(r => r.p === p);
  const right = mine.filter(r => r.ok).length;
  return { p, right, n: mine.length, pct: mine.length ? Math.round(right / mine.length * 100) : null };
});

export function ordered(s, rows) {
  const have = new Set(rows.map(r => r.id));
  const known = (s.order || []).filter(id => have.has(id));
  const seen = new Set(known);
  return [...known, ...rows.map(r => r.id).filter(id => !seen.has(id))];
}

export async function lastSession() {
  const rows = (await listMeta('host:'))
    .map(r => { const [, slug, tier] = r.key.split(':'); return { slug, tier, at: r.value?.at || 0, asked: Object.keys(r.value?.results || {}).length, players: r.value?.players?.length || 0 }; })
    .filter(r => r.asked || r.players)
    .sort((a, b) => b.at - a.at);
  return rows[0] || null;
}
