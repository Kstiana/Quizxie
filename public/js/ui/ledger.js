import { svg } from '../lib/dom.js';

// Tally marks: four strokes and a slash make a gate of five.
export function tally(n, label) {
  if (!n) return null;
  const gates = Math.floor(n / 5);
  const rest = n % 5;
  const shown = Math.min(gates, 4);
  const w = shown * 34 + (rest ? rest * 7 + 2 : 0) + (gates > 4 ? 28 : 0);
  const parts = [];
  for (let g = 0; g < shown; g++) {
    const x = g * 34;
    for (let k = 0; k < 4; k++) parts.push(svg('line', { x1: x + 4 + k * 7, y1: 3, x2: x + 4 + k * 7, y2: 25 }));
    parts.push(svg('line', { x1: x, y1: 21, x2: x + 29, y2: 7 }));
  }
  for (let k = 0; k < rest; k++) parts.push(svg('line', { x1: shown * 34 + 4 + k * 7, y1: 3, x2: shown * 34 + 4 + k * 7, y2: 25 }));
  const out = svg('svg', { viewBox: `0 0 ${Math.max(w, 10)} 28`, height: 28, width: Math.max(w, 10), class: 'tally', role: 'img', 'aria-label': label || `${n} right`, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, parts);
  if (gates > 4) {
    const t = svg('text', { x: shown * 34 + (rest ? rest * 7 + 8 : 2), y: 22, fill: 'currentColor', stroke: 'none', 'font-size': 18, 'font-weight': 700 });
    t.textContent = `+${(gates - 4) * 5}`;
    out.append(t);
  }
  return out;
}
