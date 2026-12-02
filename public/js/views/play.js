import { h, icon, shuffle } from '../lib/dom.js';
import { categories } from '../lib/cats.js';
import { getBucket } from '../lib/store.js';
import { TIERS } from '../lib/bank.js';
import { judge } from '../lib/match.js';
import { onLeave } from '../lib/router.js';
import { stamp } from '../ui/stamp.js';

export const pending = { set: null };

export async function play(slug, tier) {
  const cat = (await categories()).find(c => c.slug === slug);
  return quiz(await getBucket(slug, tier), '/bank/' + slug, `${cat ? cat.name : slug}, ${TIERS[tier].label}`);
}

export const playSearch = () => quiz(pending.set || [], '/search', 'Search quiz');

function quiz(all, back, title) {
  const box = h('section', { 'data-title': title });
  let onKey = null;
  const keys = e => onKey?.(e);
  document.addEventListener('keydown', keys);
  onLeave(() => document.removeEventListener('keydown', keys));

  if (!all.length) {
    box.append(h('div', { class: 'empty' }, h('h1', {}, 'Nothing to play yet'), h('p', {}, 'Download or generate some questions first.'), h('a', { class: 'btn', href: back }, 'Go back')));
    return box;
  }

  const setup = () => {
    onKey = null;
    const sizes = [...new Set([5, 10, 20].filter(n => n < all.length).concat(all.length))];
    box.replaceChildren(
      h('a', { class: 'back', href: back }, icon('back'), 'Leave quiz'),
      h('h1', {}, title),
      h('p', { class: 'lead' }, `${all.length} questions available. How many do you want?`),
      h('div', { class: 'row' }, sizes.map(n => h('button', { class: 'btn', type: 'button', onclick: () => run(n) }, n === all.length ? `All ${n}` : String(n)))));
  };

  const run = n => {
    const set = shuffle(all).slice(0, n);
    const missed = [];
    let i = 0;
    let score = 0;

    const finish = () => {
      onKey = null;
      const pct = Math.round(score / set.length * 100);
      const [word, tone] = pct === 100 ? ['Perfect', 'pass'] : pct >= 60 ? ['Well played', 'pass'] : ['Go again', 'fail'];
      box.replaceChildren(
        h('div', { class: 'result' },
          h('div', {}, h('h1', {}, `${score} of ${set.length}`), h('p', { class: 'lead' }, `${pct} percent correct.`)),
          stamp(word, tone)),
        missed.length
          ? h('div', { class: 'list' }, h('h2', {}, 'Review the misses'), missed.map(q =>
              h('article', { class: 'slip' }, h('div', { class: 'slip-body' },
                h('p', { class: 'slip-q' }, q.text),
                h('p', { class: 'verdict good' }, icon('check'), q.answer),
                q.explanation ? h('p', { class: 'why' }, q.explanation) : null))))
          : h('p', { class: 'lead' }, 'Not a single miss.'),
        h('div', { class: 'row tools' }, h('button', { class: 'btn', type: 'button', onclick: () => run(n) }, 'Play again'), h('a', { class: 'btn ghost', href: back }, 'Back')));
    };

    const step = () => {
      if (i >= set.length) return finish();
      const q = set[i];
      const typed = q.type === 'text_input' || !q.wrong.length;
      let answered = false;
      const fb = h('div', { class: 'fb', role: 'status' });
      const next = h('button', { class: 'btn', type: 'button', hidden: true, onclick: () => { i++; step(); } }, i + 1 === set.length ? 'See results' : 'Next question', icon('next'));
      const settle = (ok, note) => {
        answered = true;
        if (ok) score++; else missed.push(q);
        fb.replaceChildren(
          h('p', { class: 'verdict ' + (ok ? 'good' : 'bad') }, icon(ok ? 'check' : 'cross'), ok ? 'Correct' : 'Not quite'),
          note ? h('p', {}, note) : null,
          ok ? null : h('p', {}, 'The answer is ', h('strong', {}, q.answer), '.'),
          q.explanation ? h('p', { class: 'why' }, q.explanation) : null);
        next.hidden = false;
        next.focus();
      };

      let controls;
      if (typed) {
        const input = h('input', { type: 'text', class: 'big-input', 'aria-label': 'Your answer', autocomplete: 'off' });
        const check = h('button', { class: 'btn', type: 'submit' }, 'Check answer');
        controls = h('form', {
          class: 'add',
          onsubmit: e => {
            e.preventDefault();
            if (!input.value.trim() || answered) return;
            input.disabled = check.disabled = true;
            const j = judge(input.value, q.answer);
            settle(j !== 'wrong', j === 'close' ? `You typed "${input.value.trim()}". Close enough to count.` : null);
          }
        }, input, check);
        onKey = null;
        setTimeout(() => input.focus({ preventScroll: true }), 0);
      } else {
        const opts = q.type === 'boolean' ? [q.answer, ...q.wrong].sort().reverse() : shuffle([q.answer, ...q.wrong]);
        const pickOpt = k => {
          if (answered || !opts[k]) return;
          const o = opts[k];
          [...controls.children].forEach((x, j) => {
            x.disabled = true;
            if (opts[j] === q.answer) { x.classList.add('good'); x.append(' (correct answer)'); }
          });
          if (o !== q.answer) { controls.children[k].classList.add('bad'); controls.children[k].append(' (your answer)'); }
          settle(o === q.answer);
        };
        controls = h('div', { class: 'optlist' }, opts.map((o, k) => h('button', { class: 'opt', type: 'button', onclick: () => pickOpt(k) }, h('b', {}, String.fromCharCode(65 + k)), o)));
        onKey = e => {
          if (e.metaKey || e.ctrlKey || e.altKey) return;
          const k = '1234'.indexOf(e.key) >= 0 && e.key ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
          if (k >= 0 && e.key.length === 1) pickOpt(k);
        };
      }
      box.replaceChildren(
        h('a', { class: 'back', href: back }, icon('back'), 'Leave quiz'),
        h('p', { class: 'progress' }, `Question ${i + 1} of ${set.length}`),
        h('h1', { class: 'play-q' }, q.text),
        controls, fb, next);
    };
    step();
  };

  setup();
  return box;
}
