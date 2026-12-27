// Network first, so updates show up right away; saved copy when offline.
const CACHE = 'homegame-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Only touch this app's caches: the origin is shared with other Pages sites.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('homegame-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request);
    const fresh = fetch(e.request).then(res => {
      if (res.ok || res.type === 'opaque') e.waitUntil(cache.put(e.request, res.clone()));
      return res;
    });
    if (!saved) return fresh;
    // With a saved copy, do not let a weak signal hang the app.
    const slow = new Promise(done => setTimeout(done, 2500, saved));
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
