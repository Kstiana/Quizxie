import { h, icon } from '../lib/dom.js';
import { categories } from '../lib/cats.js';
import { bucketCounts } from '../lib/store.js';
import { TIERS, pull, PULL_LIMIT } from '../lib/bank.js';
import { describe } from '../lib/api.js';
import { notFound } from './misc.js';

const sheet = (cat, tier, count, note = '') => {
  const status = h('p', { class: 'status', role: 'status' }, note);
  const meter = h('div', { class: 'meter', hidden: true }, h('span'));
  const get = h('button', { class: 'btn ghost', type: 'button' }, icon('down'), count ? 'Get more' : 'Download');
  const root = h('article', { class: 'sheet sheet-' + tier },
    h('header', { class: 'sheet-band' }, h('h2', {}, TIERS[tier].label)),
    h('div', { class: 'sheet-body' },
      h('p', { class: 'count' }, h('strong', {}, String(count)), count === 1 ? 'question saved' : 'questions saved'),
      meter,
      h('div', { class: 'row' },
        count
          ? [h('a', { class: 'btn', href: `/host/${cat.slug}/${tier}` }, 'Host'), h('a', { class: 'btn ghost', href: `/stage/${cat.slug}/${tier}` }, icon('stage'), 'Stage'), h('a', { class: 'btn ghost', href: `/play/${cat.slug}/${tier}` }, icon('play'), 'Play')]
          : null,
        get),
      status));

  let ctl;
  get.addEventListener('click', async () => {
    if (ctl) return ctl.abort();
    ctl = new AbortController();
    get.replaceChildren('Cancel');
    meter.hidden = false;
    status.textContent = 'Downloading';
    let result;
    try {
      const saved = await pull({ cat: cat.slug, tier, signal: ctl.signal, onProgress: n => { meter.style.setProperty('--p', Math.min(1, n / PULL_LIMIT)); status.textContent = `${n} saved so far`; } });
      result = saved ? `Added ${saved} questions.` : 'Nothing new. This round is fully downloaded.';
    } catch (e) {
      result = e.name === 'AbortError' ? 'Stopped. Everything fetched so far is saved.' : describe(e);
    }
    const counts = await bucketCounts();
    root.replaceWith(sheet(cat, tier, counts[cat.slug + '|' + tier] || 0, result));
  });
  return root;
};

export async function bank(slug) {
  const cat = (await categories()).find(c => c.slug === slug);
  if (!cat) return notFound();
  const counts = await bucketCounts();
  return h('section', { 'data-title': cat.name },
    h('a', { class: 'back', href: '/' }, icon('back'), 'All rounds'),
    h('h1', {}, cat.name),
    h('p', { class: 'lead' }, 'Three difficulty sheets. Download what you need, then host it from this device.'),
    h('div', { class: 'sheets' }, Object.keys(TIERS).map(t => sheet(cat, t, counts[slug + '|' + t] || 0))));
}
