// unload-delivery.js: which way of sending survives leaving the page, and what batching and retries do.
// Run: node unload-delivery.js (needs Playwright). Uses batched-logger.js from this folder.
const fs = require('fs'), path = require('path');
const { serve, launch } = require('./lib');
const lib = fs.readFileSync(path.join(__dirname, 'batched-logger.js'), 'utf8');

(async () => {
  const got = { requests: 0, events: new Map(), byPath: {}, failNext: 0 };
  const srv = await serve((req, res) => {
    if (req.url === '/logger.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(lib); }
    if (req.method === 'POST') { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => {
      got.requests += 1; got.byPath[req.url] = (got.byPath[req.url] || 0) + 1;
      if (got.failNext > 0) { got.failNext -= 1; res.writeHead(503); return res.end(); }
      try { for (const e of JSON.parse(b).events || [JSON.parse(b)]) got.events.set(e.id || `${req.url}-${got.events.size}`, e); } catch { /* ignore */ }
      res.writeHead(204); res.end(); }); return; }
    res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>t</title><script src="/logger.js"></script>');
  });
  const browser = await launch();
  const count = (prefix) => [...got.events.values()].filter((e) => (e.variant || '').startsWith(prefix)).length;

  // A. Three ways to send one event while the page is being closed.
  for (const variant of ['plain-fetch', 'fetch-keepalive', 'sendBeacon']) {
    const ctx = await browser.newContext(); const page = await ctx.newPage(); await page.goto(srv.url);
    await page.evaluate((v) => { addEventListener('pagehide', () => {
      const body = JSON.stringify({ events: [{ id: v + Math.random(), variant: v, pad: 'x'.repeat(30000) }] });
      if (v === 'plain-fetch') fetch('/ingest', { method: 'POST', body });
      if (v === 'fetch-keepalive') fetch('/ingest', { method: 'POST', body, keepalive: true });
      if (v === 'sendBeacon') navigator.sendBeacon('/ingest', body); }); }, variant);
    await page.goto('about:blank'); await new Promise((r) => setTimeout(r, 400)); await ctx.close();   // navigate away: the page is torn down
  }
  console.log('A. one 30 KB event sent from pagehide while the tab navigates away');
  for (const v of ['plain-fetch', 'fetch-keepalive', 'sendBeacon']) console.log(`   ${v.padEnd(16)} delivered: ${count(v)} of 1`);
  console.log('   (On localhost all three arrive. Only keepalive and sendBeacon are GUARANTEED to outlive the page. A plain fetch can be cancelled on a slow link.)');

  // B. Batching: 100 events and a server that fails twice.
  got.requests = 0; got.events.clear(); got.byPath = {}; got.failNext = 2;
  const page = await (await browser.newContext()).newPage(); await page.goto(srv.url);
  await page.evaluate(() => { window.L = new BatchedLogger({ endpoint: '/ingest', maxBatch: 20, flushMs: 100 }); for (let i = 0; i < 100; i += 1) L.log('info', 'event ' + i); });
  await page.waitForTimeout(3500);
  console.log(`\nB. 100 events, batches of 20, the server fails the first 2 requests`);
  console.log(`   HTTP requests: ${got.requests} (naive logging would make 100)   events stored: ${got.events.size}   (ids make a retry safe to deduplicate)`);

  // C. The queue is bounded when the server is unreachable.
  const r = await page.evaluate(() => { const l = new BatchedLogger({ endpoint: 'http://127.0.0.1:9/never', maxBatch: 100000, maxQueue: 500, flushMs: 60000 }); for (let i = 0; i < 1200; i += 1) l.log('info', 'x' + i); return { queued: l.queue.length, dropped: l.dropped, oldest: l.queue[0].message }; });
  console.log(`\nC. 1200 events while offline, maxQueue 500: queued ${r.queued}, dropped ${r.dropped}, oldest kept ${r.oldest}`);
  await browser.close(); srv.close();
})();
