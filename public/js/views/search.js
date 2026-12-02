import { h } from '../lib/dom.js';
import { categories } from '../lib/cats.js';
import { TIERS } from '../lib/bank.js';
import { getAll } from '../lib/store.js';
import { pending } from './play.js';

const fold = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function run(rows, query, cat, tier) {
  const phrase = fold(query);
  const terms = phrase.split(' ').filter(Boolean);
  const out = [];
  for (const r of rows) {
    if ((cat && r.cat !== cat) || (tier && r.tier !== tier)) continue;
    if (!terms.length) { out.push([0, r]); continue; }
    const { t, rest } = r.n;
    if (!terms.every(w => t.includes(w) || rest.includes(w))) continue;
    out.push([t.includes(phrase) ? (t.startsWith(phrase) ? 4 : 3) : terms.every(w => t.includes(w)) ? 2 : 1, r]);
  }
  return out.sort((a, b) => b[0] - a[0] || (a[1].id < b[1].id ? -1 : 1)).map(x => x[1]);
}

// Wraps matches in <mark> using the visitor's own words; accents are matched as typed.
function lit(text, query) {
  const words = [...new Set(query.trim().split(/\s+/).filter(w => w.length > 1))];
  if (!words.length) return text;
  const re = new RegExp('(' + words.map(esc).join('|') + ')', 'gi');
  return text.split(re).map((part, i) => (i % 2 ? h('mark', {}, part) : part));
}

export async function search() {
  const [rows, cats] = await Promise.all([getAll(), categories().catch(() => [])]);
  if (!rows.length) {
    return h('section', { class: 'empty', 'data-title': 'Search' },
      h('h1', {}, 'Nothing to search yet'),
      h('p', {}, 'Search covers the questions saved on this device. Download a round first.'),
      h('a', { class: 'btn', href: '/' }, 'Open the rounds'));
  }
  rows.forEach(r => { r.n = { t: fold(r.text), rest: fold([r.answer, ...r.wrong, r.explanation || '', ...r.tags].join(' ')) }; });
  const names = Object.fromEntries(cats.map(c => [c.slug, c.name]));
  let results = [];
  let shown = 25;
  let timer;

  const input = h('input', { type: 'search', class: 'big-input', 'aria-label': 'Search saved questions', placeholder: 'Search questions, answers and tags', autocomplete: 'off' });
  const catSel = h('select', { 'aria-label': 'Category' }, h('option', { value: '' }, 'All categories'), cats.map(c => h('option', { value: c.slug }, c.name)));
  const tierSel = h('select', { 'aria-label': 'Difficulty' }, h('option', { value: '' }, 'Any difficulty'), Object.entries(TIERS).map(([k, t]) => h('option', { value: k }, t.label)));
  const info = h('p', { class: 'status', role: 'status' });
  const list = h('div', { class: 'list' });
  const more = h('button', { class: 'btn ghost more', type: 'button', onclick: () => { shown += 25; paint(); } });
  const playBtn = h('a', { class: 'btn small', href: '/play/search', onclick: () => { pending.set = results.slice(0, 200); } }, 'Play these');

  const paint = () => {
    info.textContent = results.length ? `${results.length} ${results.length === 1 ? 'match' : 'matches'} in your saved questions` : 'No matches. Try fewer words or another category.';
    list.replaceChildren(...results.slice(0, shown).map(r =>
      h('article', { class: 'slip' }, h('div', { class: 'slip-body' },
        h('p', { class: 'slip-q' }, lit(r.text, input.value)),
        h('p', { class: 'src' }, `${names[r.cat] || r.cat}, ${TIERS[r.tier].label}`),
        h('details', {}, h('summary', {}, 'Show answer'), h('div', { class: 'under-open' }, h('strong', {}, lit(r.answer, input.value)), r.explanation ? h('p', { class: 'why' }, r.explanation) : null))))));
    more.hidden = shown >= results.length;
    more.textContent = `Show more (${results.length - shown} left)`;
    playBtn.hidden = !results.length;
  };

  const go = () => { results = run(rows, input.value, catSel.value, tierSel.value); shown = 25; paint(); };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(go, 150); });
  catSel.addEventListener('change', go);
  tierSel.addEventListener('change', go);
  go();

  return h('section', { 'data-title': 'Search' },
    h('h1', {}, 'Search'),
    h('div', { class: 'filters' }, input, catSel, tierSel),
    h('div', { class: 'board-row' }, info, playBtn),
    list, more);
}
