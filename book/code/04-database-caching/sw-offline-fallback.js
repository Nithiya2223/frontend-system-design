// sw-offline-fallback.js (service worker): pages work offline, with an offline page as the last resort, and safe caching rules.
const VERSION = 'v5', PAGES = `pages-${VERSION}`, ASSETS = `assets-${VERSION}`;
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(PAGES).then((c) => c.add(new Request(OFFLINE_URL, { cache: 'reload' }))));   // bypass the HTTP cache for the fallback
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();     // start the network request while the worker boots
    for (const key of await caches.keys()) if (![PAGES, ASSETS].includes(key)) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;                          // never cache writes or partial (206) responses
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try { return (await event.preloadResponse) || (await fetch(req)); }               // network first for pages
      catch { return (await caches.match(OFFLINE_URL)) || Response.error(); }           // offline: show the fallback page
    })());
    return;
  }
  if (new URL(req.url).origin === location.origin) {                                     // same-origin assets: stale-while-revalidate
    event.respondWith(caches.open(ASSETS).then(async (cache) => {
      const hit = await cache.match(req);
      const refresh = fetch(req).then((res) => { if (res.ok && res.type === 'basic') cache.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || refresh;
    }));
  }
});
