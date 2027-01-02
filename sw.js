// Oncology 3 offline cache. Bump VERSION when points.json, scores.json, nodes.json, drugs.json, trials.json or the page changes.
const VERSION = 'onc3-v47';
const FILES = ['./', './index.html', './privacy.html', './points.json', './scores.json', './nodes.json', './drugs.json', './trials.json', './manifest.webmanifest',
  './logo.png', './icon-192.png', './icon-512.png', './icon-maskable.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's own HTTP cache, so a new version never stores an old copy.
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname;
  const fresh = e.request.mode === 'navigate' || p.endsWith('/') || p.endsWith('.html') ||
    p.endsWith('.json') || p.endsWith('.webmanifest');
  if (fresh) {
    // Network first for the pages and data, so changes show on the next open; cached copy when offline.
    e.respondWith(fetch(u.href, {cache: 'no-cache'}).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, {ignoreSearch: true})
      .then(m => m || caches.match('./index.html'))));
    return;
  }
  // Cache first for pictures and other files that rarely change.
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(m => m || fetch(e.request)));
});
