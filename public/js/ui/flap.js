import { h } from '../lib/dom.js';

// The answer sits under an oxblood lid. Lifting it is the one big gesture in the app.
export function flap({ answer, why, open = false, big = false, onChange }) {
  const lid = h('button', { class: 'flap-lid', type: 'button' }, h('span', {}, 'Lift to reveal'));
  const under = h('div', { class: 'flap-under' },
    h('span', { class: 'flap-label' }, 'Answer'),
    h('strong', { class: 'flap-answer' }, answer),
    why ? h('p', { class: 'why' }, why) : null);
  const hide = h('button', { class: 'btn ghost small flap-hide', type: 'button' }, 'Cover answer');
  const root = h('div', { class: 'flap' + (big ? ' flap-big' : '') }, h('div', { class: 'flap-box' }, under, lid), hide);

  root.set = (on, quiet) => {
    root.dataset.open = String(on);
    under.inert = !on;
    lid.inert = on;
    hide.hidden = !on;
    if (!quiet) onChange?.(on);
  };
  lid.addEventListener('click', () => { root.set(true); hide.focus({ preventScroll: true }); });
  hide.addEventListener('click', () => { root.set(false); lid.focus({ preventScroll: true }); });
  root.set(open, true);
  return root;
}
