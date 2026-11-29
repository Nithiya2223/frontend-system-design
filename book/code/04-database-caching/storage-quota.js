// storage-quota.js: how much can an origin store, how much is used, and is it protected from eviction?
// Run: node storage-quota.js (needs Playwright). Quota differs by browser, device and free disk space.
const { serve, launch } = require('./lib');
(async () => {
  const srv = await serve((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>t</title>'); });
  const browser = await launch(); const page = await (await browser.newContext()).newPage(); await page.goto(srv.url);
  const mb = (n) => (n / 1048576).toFixed(1) + ' MB';
  const r = await page.evaluate(async () => {
    const est = async () => { const e = await navigator.storage.estimate(); return { usage: e.usage, quota: e.quota, details: e.usageDetails || {} }; };
    const out = { before: await est(), persistedBefore: await navigator.storage.persisted() };
    // write 30 MB into IndexedDB and 10 MB into the Cache API
    const db = await new Promise((ok) => { const q = indexedDB.open('q', 1); q.onupgradeneeded = () => q.result.createObjectStore('blobs'); q.onsuccess = () => ok(q.result); });
    await new Promise((ok) => { const t = db.transaction('blobs', 'readwrite'); t.objectStore('blobs').put(new Blob([new Uint8Array(30 * 1048576)]), 'a'); t.oncomplete = ok; });
    const cache = await caches.open('c'); await cache.put('/big', new Response(new Blob([new Uint8Array(10 * 1048576)])));
    out.after = await est();
    out.persist = await navigator.storage.persist();                    // ask the browser to protect this origin from eviction
    out.persistedAfter = await navigator.storage.persisted();
    return out;
  });
  console.log('quota for this origin      :', mb(r.before.quota), '(a share of free disk, set by the browser)');
  console.log('usage before               :', mb(r.before.usage));
  console.log('usage after 30 MB IndexedDB + 10 MB Cache API:', mb(r.after.usage));
  console.log('usage by type              :', Object.fromEntries(Object.entries(r.after.details).map(([k, v]) => [k, mb(v)])));
  console.log('persisted before / request / after:', r.persistedBefore, '/', r.persist, '/', r.persistedAfter, '(headless Chromium may deny: browsers decide by their own rules)');
  await browser.close(); srv.close();
})();
