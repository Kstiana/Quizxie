import { h } from '../lib/dom.js';
export const stamp = (word, tone = 'pass') => h('span', { class: 'stamp stamp-' + tone, role: 'img', 'aria-label': word }, word);
