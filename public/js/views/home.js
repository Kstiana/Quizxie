import { h, optionsOf } from '../lib/dom.js';
import { categories } from '../lib/cats.js';
import { bucketCounts, getAll } from '../lib/store.js';
import { TIERS } from '../lib/bank.js';
import { lastSession } from '../lib/session.js';
import { flap } from '../ui/flap.js';

const SAMPLE = {
  id: 'sample', type: 'multiple',
  text: 'Which river gives Nigeria its name?',
  answer: 'The Niger', wrong: ['The Benue', 'The Congo', 'The Volta'],
  explanation: 'Nigeria takes its name from the River Niger, which crosses the west of the country.'
};

const pick = rows => {
  const ok = rows.filter(r => r.type !== 'text_input' && r.wrong.length >= 2 && r.text.length < 160);
  return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
};

function slip(q, fromBank) {
  return h('article', { class: 'slip hero-slip', 'aria-label': fromBank ? 'A question from your bank' : 'A sample question' },
    h('div', { class: 'slip-body' },
      h('p', { class: 'slip-note' }, fromBank ? 'From your bank. Try the lid.' : 'A sample. Try the lid.'),
      h('p', { class: 'slip-q' }, q.text),
      h('ol', { class: 'opts', type: 'A' }, optionsOf(q).map(o => h('li', {}, o))),
      flap({ answer: q.answer, why: q.explanation })));
}

export async function home() {
  const [cats, counts, last, rows] = await Promise.all([categories(), bucketCounts(), lastSession(), getAll()]);
  const q = pick(rows);
  const total = slug => Object.keys(TIERS).reduce((n, t) => n + (counts[slug + '|' + t] || 0), 0);
  const lastCat = last && cats.find(c => c.slug === last.slug);

  return h('div', { 'data-title': 'Rounds' },
    h('section', { class: 'hero' },
      h('div', { class: 'hero-copy' },
        h('h1', {}, 'Quiz night, sorted.'),
        h('p', { class: 'lead' }, 'Download a round once, then host it anywhere, even with no signal. Every answer stays under a lid until you lift it.'),
        h('div', { class: 'row' },
          h('a', { class: 'btn', href: '#rounds' }, 'Pick a round'),
          lastCat && TIERS[last.tier] ? h('a', { class: 'btn ghost', href: `/host/${last.slug}/${last.tier}` }, `Resume ${lastCat.name}, ${TIERS[last.tier].label}`) : null)),
      slip(q || SAMPLE, Boolean(q))),
    h('section', { id: 'rounds', 'aria-labelledby': 'rounds-h' },
      h('h2', { id: 'rounds-h' }, 'Rounds'),
      h('ul', { class: 'contents' }, cats.map(c => {
        const n = total(c.slug);
        return h('li', {},
          h('a', { href: '/bank/' + c.slug },
            h('span', { class: 'c-name' }, c.name),
            h('span', { class: 'leader', 'aria-hidden': 'true' }),
            h('span', { class: 'c-meta' }, n ? `${n} saved` : 'Not downloaded'),
            h('span', { class: 'pips', 'aria-hidden': 'true' }, Object.keys(TIERS).map(t => h('i', { class: 'pip pip-' + t, 'data-on': String(Boolean(counts[c.slug + '|' + t])) })))));
      }))));
}
