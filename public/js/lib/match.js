export const norm = s => String(s)
  .toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/&/g, ' and ')
  .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()
  .replace(/^(the|a|an)\s+/, '');

function distance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

// 'exact' | 'close' (a typo away) | 'wrong'. Years, numbers and numerals never get typo tolerance:
// "Henry VII" must not pass for "Henry VIII".
export function judge(input, answer) {
  const a = norm(input);
  const b = norm(answer);
  if (!a) return 'wrong';
  if (a === b) return 'exact';
  if (/\d/.test(b) || /\b[ivxlcdm]{2,}$/.test(b)) return 'wrong';
  const allow = b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0;
  return allow && distance(a, b) <= allow ? 'close' : 'wrong';
}
