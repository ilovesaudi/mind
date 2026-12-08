/* ذاكرتي service worker: offline copy of the app. New versions are picked up when online. */
const V = 'zakerati-7bc95fd91e', ASSETS = ['/', '/manifest.webmanifest', '/icon.svg?v=2', '/icon-192.png?v=2', '/icon-512.png?v=2', '/icon-180.png?v=2', '/privacy.html', '/fonts/fonts.css', '/fb.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r.url === location.origin + '/' ? '/' : r, cp)); return res; }).catch(() => caches.match(r).then(m => m || caches.match('/')))); return; }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })));
});
