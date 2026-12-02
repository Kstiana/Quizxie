const routes = [];
const leaving = [];
let mount;
let miss;
let version = 0;

const compile = p => new RegExp('^' + p.replace(/:[a-z]+/g, '([a-z0-9_-]+)') + '/?$');
export const route = (pattern, load) => routes.push([compile(pattern), load]);
export const onLeave = fn => leaving.push(fn);

export const go = (path, { replace = false } = {}) => {
  history[replace ? 'replaceState' : 'pushState']({}, '', path);
  return render();
};

const failure = (e, retry, describe) => {
  const box = document.createElement('section');
  box.className = 'empty';
  box.innerHTML = '<h1>That did not load</h1><p></p><button class="btn" type="button">Try again</button>';
  box.querySelector('p').textContent = describe(e);
  box.querySelector('button').addEventListener('click', retry);
  return box;
};

async function render() {
  const mine = ++version;
  leaving.splice(0).forEach(fn => { try { fn(); } catch {} });
  const path = location.pathname;
  let el;
  try {
    const hit = routes.map(([re, load]) => [path.match(re), load]).find(([m]) => m);
    el = hit ? await hit[1](...hit[0].slice(1)) : await miss();
  } catch (e) {
    el = failure(e, render, router.describe);
  }
  if (mine !== version) return;
  const swap = () => {
    mount.replaceChildren(el);
    document.body.toggleAttribute('data-bare', el.hasAttribute('data-bare'));
    document.title = (el.dataset.title ? el.dataset.title + ' | ' : '') + 'Learno';
    document.querySelectorAll('.nav a').forEach(a => {
      const to = a.getAttribute('href');
      a.toggleAttribute('aria-current', to === path || (to === '/' && /^\/(bank|host|play|stage)\b/.test(path)));
    });
    const title = el.querySelector('h1');
    if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(swap);
  else swap();
}

export const router = { describe: e => e?.message || 'Try again in a moment.' };

export function start({ into, notFound, describe }) {
  mount = into;
  miss = notFound;
  router.describe = describe;
  addEventListener('popstate', render);
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || a.hasAttribute('download')) return;
    if (a.pathname === location.pathname && a.hash) return;
    e.preventDefault();
    if (a.pathname + a.search !== location.pathname + location.search) go(a.pathname + a.search);
  });
  return render();
}
