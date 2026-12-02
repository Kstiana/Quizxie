import { h, say } from '../lib/dom.js';
import { sane } from '../lib/bank.js';
import { passcode } from '../lib/api.js';
import { getAll, putMany, wipe } from '../lib/store.js';
import { setTheme, getTheme } from '../lib/theme.js';
import { go } from '../lib/router.js';

const mb = n => (n / 1048576).toFixed(1) + ' MB';
const refresh = () => go(location.pathname, { replace: true });

export async function settings() {
  const rows = await getAll();
  const est = await (navigator.storage?.estimate?.() ?? Promise.resolve(null)).catch(() => null);
  const persisted = await (navigator.storage?.persisted?.() ?? Promise.resolve(true)).catch(() => true);

  const picker = h('input', {
    type: 'file', accept: 'application/json,.json', hidden: true,
    onchange: async e => {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 52428800) return say('That file is too large to import.');
      try {
        const data = JSON.parse(await file.text());
        if (data?.app !== 'learno' || !Array.isArray(data.questions)) throw new Error('shape');
        const good = data.questions.map(sane).filter(Boolean);
        for (let i = 0; i < good.length; i += 500) await putMany(good.slice(i, i + 500));
        say(`Imported ${good.length} questions.`);
        refresh();
      } catch { say('That file is not a Learno export.'); }
    }
  });

  const exportLibrary = () => {
    const blob = new Blob([JSON.stringify({ app: 'learno', version: 1, exportedAt: new Date().toISOString(), questions: rows })], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `learno-library-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const themeBtns = ['system', 'light', 'dark'].map(t => h('button', {
    class: 'btn small ghost', type: 'button', 'aria-pressed': String(getTheme() === t),
    onclick: () => { setTheme(t); themeBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(['system', 'light', 'dark'][i] === t))); }
  }, t[0].toUpperCase() + t.slice(1)));

  const code = h('input', { type: 'password', id: 's-code', value: passcode.get(), autocomplete: 'off' });

  return h('section', { 'data-title': 'Settings' },
    h('h1', {}, 'Settings'),
    h('div', { class: 'panel' },
      h('h2', {}, 'Look'),
      h('div', { class: 'row', role: 'group', 'aria-label': 'Theme' }, themeBtns)),
    h('div', { class: 'panel' },
      h('h2', {}, 'On this device'),
      h('p', {}, `${rows.length} questions saved, ${rows.filter(r => r.ai).length} of them AI generated.`),
      est ? h('p', { class: 'src' }, `${mb(est.usage)} used of roughly ${mb(est.quota)} available to this browser.`) : null,
      h('p', { class: 'src' }, 'Your library lives in this browser only. Export it to move it to another device.'),
      persisted ? null : h('button', { class: 'btn ghost small', type: 'button', onclick: async () => say(await navigator.storage.persist() ? 'The browser will keep your library.' : 'The browser declined, so it may clear data when space runs low.') }, 'Ask the browser to keep my data')),
    h('div', { class: 'panel' },
      h('h2', {}, 'Back up and restore'),
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: exportLibrary }, 'Export library'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => picker.click() }, 'Import library'), picker)),
    h('div', { class: 'panel' },
      h('h2', {}, 'AI Studio passcode'),
      h('p', { class: 'src' }, 'Only needed if the site owner set a passcode. It is stored on this device.'),
      h('form', { class: 'add', onsubmit: e => { e.preventDefault(); passcode.set(code.value); say('Passcode saved.'); } },
        h('label', { class: 'sr', for: 's-code' }, 'Studio passcode'), code, h('button', { class: 'btn small', type: 'submit' }, 'Save'))),
    h('div', { class: 'panel' },
      h('h2', {}, 'Clear data'),
      h('p', { class: 'src' }, 'Removes every saved question, draft and score from this browser. Export first if you want to keep them.'),
      h('button', { class: 'btn ghost small', type: 'button', onclick: async () => { if (!confirm('Delete all saved questions, drafts and scores from this device?')) return; await wipe(); say('Everything was cleared.'); refresh(); } }, 'Clear everything')),
    h('div', { class: 'panel' },
      h('h2', {}, 'Where the questions come from'),
      h('p', { class: 'src' }, 'Questions come from QuizBase and its upstream datasets under their original licences. Each question shows its source and licence in the host view.')));
}
