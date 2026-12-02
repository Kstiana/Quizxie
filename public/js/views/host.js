import { h, icon, say, shuffle, optionsOf } from '../lib/dom.js';
import { categories } from '../lib/cats.js';
import { getBucket } from '../lib/store.js';
import { TIERS } from '../lib/bank.js';
import { openSession, mark, stats, ordered } from '../lib/session.js';
import { flap } from '../ui/flap.js';
import { tally } from '../ui/ledger.js';
import { nothingSaved } from './misc.js';

export async function host(slug, tier) {
  const cat = (await categories()).find(c => c.slug === slug);
  const rows = await getBucket(slug, tier);
  if (!cat || !rows.length) return nothingSaved(slug);

  const { s, save } = await openSession(slug, tier);
  const byId = new Map(rows.map(r => [r.id, r]));
  const open = new Set();
  let shown = 30;

  const list = h('div', { class: 'list' });
  const more = h('button', { class: 'btn ghost more', type: 'button', onclick: () => { shown += 30; paintList(); } });
  const top = h('div');
  const name = h('input', { type: 'text', 'aria-label': 'Player name', placeholder: 'Player name', maxlength: '24', autocomplete: 'off' });
  const add = h('form', {
    class: 'add',
    onsubmit: e => {
      e.preventDefault();
      const p = name.value.trim();
      if (!p) return;
      if (s.players.includes(p)) return say(`${p} is already playing.`);
      s.players.push(p);
      s.current ||= p;
      name.value = '';
      save();
      paintBoard();
    }
  }, name, h('button', { class: 'btn small', type: 'submit' }, 'Add player'));

  const drop = p => {
    s.players = s.players.filter(x => x !== p);
    for (const id of Object.keys(s.results)) if (s.results[id].p === p) delete s.results[id];
    if (s.current === p) s.current = s.players[0] || null;
    save(); paintBoard(); paintList();
  };

  const paintBoard = () => {
    top.replaceChildren(
      h('div', { class: 'board-row' },
        h('p', { class: 'asked' }, h('strong', {}, String(Object.keys(s.results).length)), ` of ${rows.length} asked`),
        h('label', { class: 'inline' }, 'Pass mark',
          h('input', { type: 'number', min: '10', max: '100', step: '5', value: String(s.passMark), onchange: e => { s.passMark = Math.min(100, Math.max(10, Number(e.target.value) || 50)); save(); paintBoard(); } }), '%')),
      s.players.length ? h('ul', { class: 'players' }, stats(s).map(({ p, right, n, pct }) => {
        const pass = pct != null && pct >= s.passMark;
        const meter = h('div', { class: 'meter notch' }, h('span'));
        meter.style.setProperty('--p', (pct || 0) / 100);
        meter.style.setProperty('--mark', s.passMark / 100);
        return h('li', { class: 'player', 'data-on': String(s.current === p) },
          h('button', { class: 'pname', type: 'button', 'aria-pressed': String(s.current === p), onclick: () => { s.current = p; save(); paintBoard(); } }, p),
          n ? tally(right, `${p}: ${right} right`) : h('span', { class: 'quiet' }, 'No answers yet'),
          n ? h('p', { class: 'score' }, `${right} of ${n} right`) : null,
          n ? [meter, h('p', { class: 'verdict ' + (pass ? 'good' : 'bad') }, icon(pass ? 'check' : 'cross'), `${pass ? 'Pass' : 'Below the mark'}, ${pct}%`)] : null,
          h('button', { class: 'link', type: 'button', 'aria-label': 'Remove ' + p, onclick: () => drop(p) }, 'Remove'));
      })) : h('p', { class: 'quiet' }, 'Add the first player to start keeping score.'));
  };

  const rotate = h('label', { class: 'check' },
    h('input', { type: 'checkbox', checked: s.rotate, onchange: e => { s.rotate = e.target.checked; save(); } }),
    'Pass to the next player after each mark');

  const markBtn = (id, n, ok) => h('button', {
    class: 'btn small ghost', type: 'button', 'aria-pressed': String(s.results[id]?.ok === ok && s.results[id]?.p === s.current),
    onclick: () => {
      const r = mark(s, id, ok);
      if (r === 'noplayer') return say('Add a player first, then mark the answer.');
      save(); paintBoard(); swap(id, n);
    }
  }, icon(ok ? 'check' : 'cross'), ok ? 'Right' : 'Wrong');

  const card = (id, n) => {
    const q = byId.get(id);
    const res = s.results[id];
    const a = q.attribution;
    return h('article', { class: 'slip', 'data-id': id, 'data-result': res ? (res.ok ? 'right' : 'wrong') : null, 'aria-label': 'Question ' + n },
      h('span', { class: 'slip-no', 'aria-hidden': 'true' }, String(n)),
      h('div', { class: 'slip-body' },
        h('p', { class: 'slip-q' }, q.text),
        q.wrong.length ? h('ol', { class: 'opts', type: 'A' }, optionsOf(q).map(o => h('li', {}, o))) : null,
        flap({ answer: q.answer, why: q.explanation, open: open.has(id), onChange: on => { on ? open.add(id) : open.delete(id); } }),
        h('div', { class: 'row', role: 'group', 'aria-label': 'Mark question ' + n }, markBtn(id, n, true), markBtn(id, n, false)),
        res ? h('p', { class: 'verdict ' + (res.ok ? 'good' : 'bad') }, icon(res.ok ? 'check' : 'cross'), `${res.p} got it ${res.ok ? 'right' : 'wrong'}`) : null,
        a ? h('p', { class: 'src' }, `Source: ${a.source}. Licence: ${a.license}.`) : null));
  };
  const swap = (id, n) => list.querySelector(`[data-id="${CSS.escape(id)}"]`)?.replaceWith(card(id, n));

  const paintList = () => {
    const ids = ordered(s, rows);
    list.replaceChildren(...ids.slice(0, shown).map((id, i) => card(id, i + 1)));
    more.hidden = shown >= ids.length;
    more.textContent = `Show the next 30 (${ids.length - shown} left)`;
  };

  let all = false;
  const allBtn = h('button', {
    class: 'btn ghost small', type: 'button', 'aria-pressed': 'false',
    onclick: () => {
      all = !all;
      allBtn.setAttribute('aria-pressed', String(all));
      allBtn.textContent = all ? 'Cover all answers' : 'Lift all lids';
      if (all) ordered(s, rows).forEach(i => open.add(i)); else open.clear();
      list.querySelectorAll('.flap').forEach(f => f.set(all, true));
    }
  }, 'Lift all lids');

  paintBoard();
  paintList();
  return h('section', { 'data-title': `${cat.name}, ${TIERS[tier].label}` },
    h('a', { class: 'back', href: '/bank/' + slug }, icon('back'), cat.name),
    h('h1', {}, `${cat.name}, ${TIERS[tier].label}`),
    h('p', { class: 'lead' }, `${rows.length} questions ready. Add your players, ask away, and mark each answer.`),
    h('div', { class: 'row tools' },
      h('a', { class: 'btn', href: `/stage/${slug}/${tier}` }, icon('stage'), 'Stage mode'),
      h('button', { class: 'btn ghost small', type: 'button', onclick: () => { s.order = shuffle(rows.map(r => r.id)); shown = 30; save(); paintList(); say('Questions shuffled.'); } }, 'Shuffle'),
      allBtn,
      h('button', { class: 'btn ghost small', type: 'button', onclick: () => { if (!confirm('Clear every mark and score for this round?')) return; s.results = {}; save(); paintBoard(); paintList(); } }, 'Reset scores')),
    h('div', { class: 'setup' }, add, rotate),
    h('div', { class: 'board' }, top),
    list, more);
}
