/* Ridwan Library: keeps the app files available on weak internet. Book content comes from the platform database. */
const V = 'ra-lib-v3';
const SHELL = ['./', 'index.html', 'assets/app.css?v=3', 'assets/js/fb.js?v=3', 'assets/js/core.js?v=3', 'assets/js/views.js?v=3', 'assets/js/lesson.js?v=3', 'assets/js/quiz.js?v=3', 'assets/js/staff.js?v=3', 'assets/js/editor.js?v=3', 'data/catalog.json', 'img/logo-96.png', 'img/logo-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ra-') && k !== V && !k.startsWith('ridwan-')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) {
    if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) e.respondWith(caches.open(V).then(async c => (await c.match(req)) || fetch(req).then(r => { c.put(req, r.clone()); return r; })));
    return;
  }
  if (!url.pathname.startsWith('/library/')) return;
  if (url.pathname.includes('/img/')) { e.respondWith(caches.open(V).then(async c => (await c.match(req)) || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))); return; }
  // pages and code: fresh when online (3 s), saved copy otherwise
  e.respondWith(new Promise(res => {
    let done = false; const fall = () => caches.match(req).then(r => r || caches.match('index.html')).then(r => { if (!done && r) { done = true; res(r); } });
    const t = setTimeout(fall, 3000);
    fetch(req).then(r => { clearTimeout(t); if (r.ok) { const c = r.clone(); caches.open(V).then(k => k.put(req, c)); } if (!done) { done = true; res(r); } }).catch(() => { clearTimeout(t); fall().then(() => { if (!done) { done = true; res(Response.error()); } }); });
  }));
});
