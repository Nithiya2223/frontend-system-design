// local-storage.js: what localStorage costs, where it stops, and how tabs hear about changes.
// Run: node local-storage.js (needs Playwright)
const { serve, launch, round, table } = require('./lib');

(async () => {
  const srv = await serve((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>t</title><body>app'); });
  const browser = await launch(); const ctx = await browser.newContext(); const a = await ctx.newPage(); await a.goto(srv.url);

  // 1. It is SYNCHRONOUS: each call blocks the main thread until the data is read or written.
  const cost = await a.evaluate(() => {
    localStorage.clear(); const t = (fn) => { const s = performance.now(); fn(); return performance.now() - s; };
    const many = t(() => { for (let i = 0; i < 5000; i += 1) localStorage.setItem('k' + i, 'value ' + i); });
    const big = { rows: Array.from({ length: 20000 }, (_, i) => ({ id: i, name: 'item ' + i, tags: ['a', 'b'] })) };
    const json = JSON.stringify(big);
    const write = t(() => localStorage.setItem('big', json));
    const read = t(() => localStorage.getItem('big'));
    const parse = t(() => JSON.parse(localStorage.getItem('big')));
    localStorage.clear(); return { many, kb: Math.round(json.length / 1024), write, read, parse };
  });
  table([['operation', 'time (ms)', 'note'],
    ['5,000 small setItem calls', round(cost.many, 1), 'each call is a blocking round trip to storage'],
    [`setItem of one ${cost.kb} KB string`, round(cost.write, 1), 'blocks rendering and input while it runs'],
    ['getItem of that string', round(cost.read, 1), ''],
    ['getItem + JSON.parse', round(cost.parse, 1), 'parsing is on the main thread too']]);

  // 2. The quota is small (about 5 MB of characters per origin) and writing past it throws.
  const quota = await a.evaluate(() => { localStorage.clear(); const chunk = 'x'.repeat(100 * 1024); let n = 0;
    try { for (;;) { localStorage.setItem('c' + n, chunk); n += 1; } } catch (e) { localStorage.clear(); return { chunks: n, error: e.name }; } });
  console.log(`\nquota: stopped after ${quota.chunks * 100} KB of characters with ${quota.error}`);

  // 3. The storage event: fired in OTHER tabs of the same origin, never in the tab that made the change.
  const b = await ctx.newPage(); await b.goto(srv.url);
  await b.evaluate(() => { window.heard = []; addEventListener('storage', (e) => window.heard.push({ key: e.key, old: e.oldValue, now: e.newValue })); });
  await a.evaluate(() => { window.heardHere = []; addEventListener('storage', (e) => window.heardHere.push(e.key)); localStorage.setItem('theme', 'dark'); localStorage.setItem('theme', 'light'); localStorage.removeItem('theme'); });
  await b.waitForTimeout(100);
  console.log('\nstorage events in the OTHER tab :', JSON.stringify(await b.evaluate(() => window.heard)));
  console.log('storage events in the SAME tab  :', JSON.stringify(await a.evaluate(() => window.heardHere)));

  // 4. Any script on the page can read everything: this is why a token in localStorage is exposed to XSS (see Chapter 2).
  await a.evaluate(() => { localStorage.setItem('accessToken', 'eyJ-secret'); localStorage.setItem('theme', 'dark'); });
  console.log('\nwhat an injected script sees    :', JSON.stringify(await a.evaluate(() => Object.fromEntries(Object.entries(localStorage)))));
  await browser.close(); srv.close();
})();
