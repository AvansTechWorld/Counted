/* Counted — offline shell.
   Bump V whenever a cached file changes so returning visitors pick it up. */
const V = 'counted-v1';
const SHELL = [
  './',
  'index.html',
  'assets/app.css',
  'assets/core.js',
  'assets/app.js',
  'manifest.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k)))));
  self.clients.claim();
});

/* Cache first so the app opens without a signal, then fill the cache in the
   background. A navigation that misses falls back to the cached shell. */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(V).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match('index.html')))
  );
});
