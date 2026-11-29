// sw-strategies.js: three service worker caching strategies, measured. Run: node sw-strategies.js (needs Playwright)
// The server returns a number that goes up on every request, so you can SEE which copy the page received.
const { serve, launch, table } = require('./lib');

const SW = `
const CACHE = 'demo-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const cacheFirst = async (req) => {                       // good for fingerprinted assets: fastest, never revalidates
  const hit = await caches.match(req); if (hit) return hit;
  const res = await fetch(req); (await caches.open(CACHE)).put(req, res.clone()); return res;
};
const networkFirst = async (req) => {                     // good for data that must be fresh, falls back when offline
  try { const res = await fetch(req); (await caches.open(CACHE)).put(req, res.clone()); return res; }
  catch { const hit = await caches.match(req); if (hit) return hit; throw new Error('offline and not cached'); }
};
const staleWhileRevalidate = async (req) => {             // good for "fresh enough" data: instant answer, updates in the background
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const refresh = fetch(req).then((res) => { cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || refresh;
};
self.addEventListener('fetch', (e) => {
  const p = new URL(e.request.url).pathname;
  if (p === '/api/cache-first') e.respondWith(cacheFirst(e.request));
  else if (p === '/api/network-first') e.respondWith(networkFirst(e.request));
  else if (p === '/api/swr') e.respondWith(staleWhileRevalidate(e.request));
});`;

(async () => {
  let counter = 0; const hits = { 'cache-first': 0, 'network-first': 0, swr: 0 };
  const srv = await serve((req, res) => {
    const p = req.url.split('?')[0];
    if (p === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end('<!doctype html><title>sw</title>'); }
    if (p === '/sw.js') { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Service-Worker-Allowed': '/' }); return res.end(SW); }
    const m = /^\/api\/(cache-first|network-first|swr)$/.exec(p);
    if (m) { hits[m[1]] += 1; counter += 1; res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ version: counter })); }
    res.writeHead(404); res.end();
  });
  const browser = await launch();
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  await page.goto(srv.url + '/');
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; });
  await page.reload();                                                  // now the page is controlled by the service worker
  const get = (name) => page.evaluate(async (n) => { try { return (await (await fetch('/api/' + n)).json()).version; } catch { return 'ERROR'; } }, name);
  const seen = {};
  for (const n of ['cache-first', 'network-first', 'swr']) seen[n] = [await get(n), await get(n), await get(n)];
  await page.waitForTimeout(300);                                       // let background refreshes finish
  const hitsOnline = { ...hits };
  await ctx.setOffline(true);
  const offline = {}; for (const n of Object.keys(seen)) offline[n] = await get(n);
  table([['strategy', 'values seen on 3 calls', 'server requests', 'when offline', 'use it for'],
    ['cache-first', seen['cache-first'].join(', '), hitsOnline['cache-first'], offline['cache-first'], 'hashed JS, CSS, fonts, images'],
    ['network-first', seen['network-first'].join(', '), hitsOnline['network-first'], offline['network-first'], 'prices, inbox: must be fresh'],
    ['stale-while-revalidate', seen.swr.join(', '), hitsOnline.swr, offline.swr, 'feeds, avatars, config']]);
  console.log('\nValues are the server counter. cache-first never changes. network-first always shows the latest. SWR shows the previous');
  console.log('copy instantly and the newest one on the following call. Offline, network-first and SWR still answer from the cache.');
  await browser.close(); srv.close();
})();
