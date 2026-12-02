// Offline shell. `npm run build` stamps BUILD and ASSETS on every deploy.
const BUILD = 'mx5wzwwa';
const SHELL = 'learno-shell-' + BUILD;
const FONTS = 'learno-fonts';
const ASSETS = /*assets*/["/","/css/app.css","/css/tokens.css","/icons/icon-192.png","/icons/icon.svg","/index.html","/js/lib/api.js","/js/lib/bank.js","/js/lib/cats.js","/js/lib/dom.js","/js/lib/match.js","/js/lib/router.js","/js/lib/session.js","/js/lib/store.js","/js/lib/theme.js","/js/main.js","/js/theme.js","/js/ui/flap.js","/js/ui/ledger.js","/js/ui/stamp.js","/js/views/bank.js","/js/views/home.js","/js/views/host.js","/js/views/misc.js","/js/views/play.js","/js/views/search.js","/js/views/settings.js","/js/views/stage.js","/js/views/studio.js","/manifest.webmanifest"]/*end*/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (/(^|\.)(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('/index.html')));
    return;
  }
  e.respondWith(caches.open(SHELL).then(async c => {
    const hit = await c.match(req);
    const fresh = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || fresh;
  }));
});
