import { h, say } from '../lib/dom.js';
import { categories } from '../lib/cats.js';
import { TIERS } from '../lib/bank.js';
import { generate, describe, passcode, ApiError } from '../lib/api.js';
import { getMeta, setMeta, putMany, getAll } from '../lib/store.js';

const str = v => typeof v === 'string' && v.trim() ? v.trim() : null;

const shape = (raw, cat, tier) => (Array.isArray(raw) ? raw : []).map(r => {
  const text = str(r?.text);
  const answer = str(r?.answer);
  const wrong = Array.isArray(r?.wrong) ? [...new Set(r.wrong.map(str).filter(w => w && w.toLowerCase() !== answer?.toLowerCase()))] : [];
  if (!text || !answer || wrong.length !== 3) return null;
  return {
    id: 'ai-' + crypto.randomUUID(), bucket: cat + '|' + tier, cat, tier, difficulty: tier, type: 'multiple',
    text, answer, wrong, explanation: str(r.explanation), tags: [],
    attribution: { author: 'Groq language model', source: 'groq', license: 'AI generated, unverified', licenseUrl: null, url: null, modifications: [] },
    updatedAt: new Date().toISOString(), ai: true
  };
}).filter(Boolean);

export async function studio() {
  const cats = await categories();
  let drafts = (await getMeta('drafts')) || [];
  const keep = () => setMeta('drafts', drafts);

  const field = (id, label, el) => h('div', { class: 'field' }, h('label', { for: id }, label), el);
  const catSel = h('select', { id: 'g-cat' }, cats.map(c => h('option', { value: c.slug }, c.name)));
  const tierSel = h('select', { id: 'g-tier' }, Object.entries(TIERS).map(([k, t]) => h('option', { value: k }, t.label)));
  const countSel = h('select', { id: 'g-count' }, [5, 10].map(n => h('option', { value: String(n) }, String(n))));
  const topic = h('input', { id: 'g-topic', type: 'text', maxlength: '80', placeholder: 'Optional, such as the Nigerian civil war', autocomplete: 'off' });
  const status = h('p', { class: 'status', role: 'status' });
  const list = h('div', { class: 'list' });

  const code = h('input', { id: 'g-code', type: 'password', autocomplete: 'off', 'aria-label': 'Studio passcode' });
  const lock = h('form', { class: 'add lock', hidden: true, onsubmit: e => { e.preventDefault(); passcode.set(code.value); lock.hidden = true; go.click(); } },
    code, h('button', { class: 'btn small', type: 'submit' }, 'Unlock and generate'));

  const approveAll = h('button', { class: 'btn ghost', type: 'button', onclick: async () => { await putMany(drafts); say(`Approved ${drafts.length} questions.`); drafts = []; await keep(); paint(); } }, 'Approve all');
  const drop = d => { drafts = drafts.filter(x => x.id !== d.id); keep(); paint(); };

  function paint() {
    list.replaceChildren(...drafts.map(d =>
      h('article', { class: 'slip draft' }, h('div', { class: 'slip-body' },
        h('p', { class: 'slip-note' }, 'AI draft, not yet checked'),
        h('p', { class: 'slip-q' }, d.text),
        h('ul', { class: 'opts plain' }, [d.answer, ...d.wrong].map(o => h('li', { class: o === d.answer ? 'is-answer' : '' }, o, o === d.answer ? h('span', { class: 'tag' }, 'Marked correct') : null))),
        d.explanation ? h('p', { class: 'why' }, d.explanation) : null,
        h('p', { class: 'src' }, `${cats.find(c => c.slug === d.cat)?.name || d.cat}, ${TIERS[d.tier].label}`),
        h('div', { class: 'row' },
          h('button', { class: 'btn small', type: 'button', onclick: async () => { await putMany([d]); drop(d); say('Approved and added to the bank.'); } }, 'Approve'),
          h('button', { class: 'btn small ghost', type: 'button', onclick: () => drop(d) }, 'Reject'))))));
    approveAll.hidden = !drafts.length;
  }

  const go = h('button', { class: 'btn', type: 'button' }, 'Generate drafts');
  let ctl = null;
  go.addEventListener('click', async () => {
    if (ctl) return ctl.abort();
    ctl = new AbortController();
    go.textContent = 'Cancel';
    status.textContent = 'Writing questions';
    try {
      const cat = cats.find(c => c.slug === catSel.value);
      const raw = await generate({ category: cat.name, tier: tierSel.value, topic: topic.value.trim(), count: Number(countSel.value) }, ctl.signal);
      const have = new Set((await getAll()).map(r => r.text.toLowerCase()).concat(drafts.map(d => d.text.toLowerCase())));
      const fresh = shape(raw, cat.slug, tierSel.value).filter(d => !have.has(d.text.toLowerCase()));
      drafts = [...fresh, ...drafts];
      await keep();
      paint();
      status.textContent = fresh.length ? `${fresh.length} new drafts to check.` : 'No usable new questions came back. Try again or change the topic.';
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { lock.hidden = false; code.focus(); }
      status.textContent = e.name === 'AbortError' ? 'Cancelled.' : describe(e);
    }
    ctl = null;
    go.textContent = 'Generate drafts';
  });

  paint();
  return h('section', { 'data-title': 'AI Studio' },
    h('h1', {}, 'AI Studio'),
    h('p', { class: 'lead' }, 'Generate new questions with Groq. Drafts stay out of the bank and quizzes until you approve them. Check every answer first, because models get facts wrong.'),
    h('div', { class: 'form' }, field('g-cat', 'Category', catSel), field('g-tier', 'Difficulty', tierSel), field('g-count', 'How many', countSel), field('g-topic', 'Topic', topic)),
    h('div', { class: 'row tools' }, go, approveAll),
    lock, status, list);
}
