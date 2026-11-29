// cache-api.js: the Cache API stores Request -> Response pairs. It is available in pages AND service workers.
// Run: node cache-api.js (needs Playwright)
const { serve, launch } = require('./lib');
(async () => {
  const srv = await serve((req, res) => { if (req.url.startsWith('/data')) { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ url: req.url, at: Date.now() })); }
    res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>t</title>'); });
  const browser = await launch(); const page = await (await browser.newContext()).newPage(); await page.goto(srv.url);
  const r = await page.evaluate(async () => {
    const out = {}; const cache = await caches.open('api-v1');
    await cache.add('/data?id=1');                                                       // fetch AND store (add = fetch + put)
    const first = await (await cache.match('/data?id=1')).json();
    await new Promise((ok) => setTimeout(ok, 30));
    const again = await (await cache.match('/data?id=1')).json();
    out.sameCopy = first.at === again.at;                                                 // no network: the stored copy, forever, until you replace it
    out.otherQuery = (await cache.match('/data?id=2')) === undefined;                     // the query string is part of the key
    out.ignoreSearch = !!(await cache.match('/data?id=2', { ignoreSearch: true }));
    out.post = await cache.put(new Request('/data', { method: 'POST' }), new Response('x')).catch((e) => e.name);      // only GET can be stored
    const partial = new Response('abc', { status: 206 }); out.partial = await cache.put('/p', partial).catch((e) => e.name);   // 206 is refused
    await cache.put('/vary', new Response('x', { headers: { Vary: '*' } })).catch(() => {}); out.varyStar = (await cache.match('/vary')) === undefined;
    out.keys = (await cache.keys()).map((k) => new URL(k.url).pathname + new URL(k.url).search);
    await caches.open('api-v0'); out.caches = await caches.keys();
    await caches.delete('api-v0'); out.after = await caches.keys();
    return out;
  });
  console.log('same stored copy returned twice (no refetch) :', r.sameCopy);
  console.log('/data?id=2 found by default                  :', !r.otherQuery, ' with ignoreSearch:', r.ignoreSearch);
  console.log('put() of a POST request                      :', r.post);
  console.log('put() of a 206 partial response              :', r.partial);
  console.log('response with Vary: * can be matched         :', !r.varyStar);
  console.log('keys in the cache                            :', r.keys.join(', '));
  console.log('caches before / after deleting api-v0        :', r.caches.join(', '), '/', r.after.join(', '));
  await browser.close(); srv.close();
})();
