import { h, icon, say, optionsOf } from '../lib/dom.js';
import { categories } from '../lib/cats.js';
import { getBucket } from '../lib/store.js';
import { TIERS } from '../lib/bank.js';
import { openSession, mark, stats, ordered } from '../lib/session.js';
import { onLeave } from '../lib/router.js';
import { flap } from '../ui/flap.js';
import { nothingSaved } from './misc.js';

// Full-screen reading view for a TV or projector. Keyboard first: Space lifts the lid.
export async function stage(slug, tier) {
  const cat = (await categories()).find(c => c.slug === slug);
  const rows = await getBucket(slug, tier);
  if (!cat || !rows.length) return nothingSaved(slug, 'put on stage');

  const { s, save } = await openSession(slug, tier);
  const byId = new Map(rows.map(r => [r.id, r]));
  const ids = ordered(s, rows);
  let i = Math.min(Math.max(s.stage || 0, 0), ids.length - 1);
  let lid;

  const root = h('section', { class: 'stage', 'data-bare': true, 'data-title': `Stage, ${cat.name}` });

  const go = d => { i = Math.min(ids.length - 1, Math.max(0, i + d)); s.stage = i; save(); paint(); };
  const cycle = () => {
    if (s.players.length < 2) return;
    s.current = s.players[(s.players.indexOf(s.current) + 1) % s.players.length];
    save(); paint();
  };
  const grade = ok => {
    if (mark(s, ids[i], ok) === 'noplayer') return say('Add players on the host desk first.');
    save(); paint();
  };

  function paint() {
    const q = byId.get(ids[i]);
    const res = s.results[ids[i]];
    lid = flap({ answer: q.answer, why: q.explanation, big: true });
    root.replaceChildren(
      h('header', { class: 'stage-top' },
        h('a', { class: 'btn ghost small', href: `/host/${slug}/${tier}` }, icon('back'), 'Exit stage'),
        h('p', { class: 'stage-count' }, `Question ${i + 1} of ${ids.length}`),
        h('ul', { class: 'stage-players' }, stats(s).map(({ p, right }) =>
          h('li', { 'data-on': String(s.current === p) }, h('button', { type: 'button', onclick: () => { s.current = p; save(); paint(); } }, p, h('b', {}, String(right))))))),
      h('div', { class: 'stage-main' },
        h('h1', { class: 'stage-q' }, q.text),
        q.wrong.length ? h('ol', { class: 'stage-opts', type: 'A' }, optionsOf(q).map(o => h('li', {}, o))) : null,
        lid,
        res ? h('p', { class: 'verdict ' + (res.ok ? 'good' : 'bad') }, icon(res.ok ? 'check' : 'cross'), `${res.p} got it ${res.ok ? 'right' : 'wrong'}`) : null),
      h('footer', { class: 'stage-bar' },
        h('button', { class: 'btn ghost', type: 'button', disabled: i === 0, onclick: () => go(-1) }, icon('back'), 'Previous'),
        h('div', { class: 'row' },
          h('button', { class: 'btn ghost', type: 'button', onclick: () => grade(true) }, icon('check'), 'Right'),
          h('button', { class: 'btn ghost', type: 'button', onclick: () => grade(false) }, icon('cross'), 'Wrong')),
        h('button', { class: 'btn', type: 'button', disabled: i === ids.length - 1, onclick: () => go(1) }, 'Next', icon('next'))),
      h('p', { class: 'stage-keys' }, 'Space lifts the lid. Arrow keys move. R marks right, W marks wrong, P switches player.'));
    root.querySelector('.stage-main h1').tabIndex = -1;
  }

  const keys = e => {
    if (e.target.closest?.('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'arrowright') go(1);
    else if (k === 'arrowleft') go(-1);
    else if (k === 'r') grade(true);
    else if (k === 'w') grade(false);
    else if (k === 'p') cycle();
    else if ((k === ' ' || k === 'enter') && !e.target.closest?.('button, a')) lid.set(lid.dataset.open !== 'true');
    else return;
    e.preventDefault();
  };
  document.addEventListener('keydown', keys);
  onLeave(() => document.removeEventListener('keydown', keys));

  paint();
  return root;
}
