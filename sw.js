/* Food Log helper: keeps a copy of the app so the Home Screen icon opens with no connection.
   It stores only the app page itself. Your food data never passes through here. */
const CACHE = 'foodlog-shell-v1';
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add(new Request('./', { cache: 'reload' }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;            /* barcode lookups go straight to the network */
  const scope = new URL(self.registration.scope).pathname;
  if (url.pathname !== scope && url.pathname !== scope + 'index.html') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match('./');
    const fresh = fetch(new Request('./', { cache: 'no-cache' }))
      .then((res) => { if (res && res.ok) cache.put('./', res.clone()); return res; });
    if (cached) { event.waitUntil(fresh.catch(() => {})); return cached; }   /* open instantly, update in the background */
    return fresh;
  })());
});
