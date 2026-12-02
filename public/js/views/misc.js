import { h } from '../lib/dom.js';

export const notFound = () => h('section', { class: 'empty', 'data-title': 'Not found' },
  h('h1', {}, 'No page here'),
  h('p', {}, 'That address does not lead anywhere in Learno.'),
  h('a', { class: 'btn', href: '/' }, 'Back to the rounds'));

export const nothingSaved = (slug, what = 'host') => h('section', { class: 'empty', 'data-title': 'No questions yet' },
  h('h1', {}, 'No questions yet'),
  h('p', {}, `Download this round first, then come back to ${what} it.`),
  h('a', { class: 'btn', href: '/bank/' + slug }, 'Go to downloads'));
