const NS = 'http://www.w3.org/2000/svg';

export const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
};

export const svg = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  kids.flat().forEach(k => k && el.append(k));
  return el;
};

const PATHS = {
  check: 'M4.5 12.5l5 5L19.5 7',
  cross: 'M6 6l12 12M18 6L6 18',
  back: 'M14.5 5l-7 7 7 7',
  next: 'M9.5 5l7 7-7 7',
  down: 'M12 4v12m0 0l-5-5m5 5l5-5M5 20h14',
  stage: 'M4 5h16v11H4zM9 20h6M12 16v4',
  play: 'M8 5l11 7-11 7z'
};

export const icon = name => svg('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'ico' }, svg('path', { d: PATHS[name] }));

export const shuffle = a => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

// Same question, same option order every time: lets a host read the same layout twice.
const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const seeded = (arr, seed) => arr.map((v, i) => [v, hash(seed + i)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);

export const optionsOf = q => (q.type === 'boolean' ? [q.answer, ...q.wrong].sort().reverse() : seeded([q.answer, ...q.wrong], q.id));

let timer;
export function say(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => { el.textContent = ''; }, 3200);
}
