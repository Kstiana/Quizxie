// WCAG contrast check for every text/background pair the design uses. Exits 1 on any failure.
const lum = hex => {
  const [r, g, b] = hex.replace('#', '').match(/../g).map(v => parseInt(v, 16) / 255).map(c => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4));
  return .2126 * r + .7152 * g + .0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

const light = { bg: '#EFE3CA', paper: '#F8F1E1', ink: '#2A0C0E', muted: '#6A4B42', accent: '#5E1218', onAccent: '#F8F1E1', hover: '#7A1A21', lid: '#5E1218', onLid: '#F2E6CC', under: '#E6D2A8', onUnder: '#2A0C0E', good: '#3E5B2A', bad: '#8C1B22', easy: '#A9B77E', onEasy: '#2A0C0E', medium: '#DDA94B', onMedium: '#2A0C0E', hard: '#5E1218', onHard: '#F2E6CC' };
const dark = { bg: '#1C0A0B', paper: '#2A1113', ink: '#EBDDC3', muted: '#B79F8A', accent: '#E2C48F', onAccent: '#1C0A0B', hover: '#F0D6A6', lid: '#7A1D24', onLid: '#F2E6CC', under: '#E2C48F', onUnder: '#2A0C0E', good: '#A9C27A', bad: '#F29A8F', easy: '#A9B77E', onEasy: '#2A0C0E', medium: '#DDA94B', onMedium: '#2A0C0E', hard: '#5E1218', onHard: '#F2E6CC' };
const stage = { bg: '#2A0A0D', paper: '#3A1014', ink: '#F2E6CC', muted: '#CDB894', accent: '#E2C48F', onAccent: '#2A0A0D', lid: '#7A1D24', onLid: '#F2E6CC', under: '#E2C48F', onUnder: '#2A0C0E', good: '#A9C27A', bad: '#F29A8F' };

const pairs = t => [
  ['ink on bg', t.ink, t.bg, 7], ['ink on paper', t.ink, t.paper, 7],
  ['muted on bg', t.muted, t.bg, 4.5], ['muted on paper', t.muted, t.paper, 4.5],
  ['accent on bg (links, ring)', t.accent, t.bg, 4.5],
  ['button: onAccent on accent', t.onAccent, t.accent, 4.5],
  ['button hover: onAccent on hover', t.onAccent, t.hover ?? t.accent, 4.5],
  ['lid: onLid on lid', t.onLid, t.lid, 4.5], ['answer strip', t.onUnder, t.under, 7],
  ['good on paper', t.good, t.paper, 4.5], ['bad on paper', t.bad, t.paper, 4.5],
  ['good on bg', t.good, t.bg, 4.5], ['bad on bg', t.bad, t.bg, 4.5],
  ...(t.easy ? [['easy band', t.onEasy, t.easy, 4.5], ['medium band', t.onMedium, t.medium, 4.5], ['hard band', t.onHard, t.hard, 4.5]] : [])
];

let failed = 0;
for (const [name, theme] of [['light', light], ['dark', dark], ['stage', stage]]) {
  console.log(`\n${name}`);
  for (const [label, fg, bg, min] of pairs(theme)) {
    const r = ratio(fg, bg);
    const ok = r >= min;
    if (!ok) failed++;
    console.log(`  ${ok ? 'pass' : 'FAIL'}  ${r.toFixed(2).padStart(5)}  (need ${min})  ${label}`);
  }
}
console.log(failed ? `\n${failed} pair(s) failed` : '\nAll pairs pass');
process.exit(failed ? 1 : 0);
