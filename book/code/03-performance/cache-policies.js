// cache-policies.js: what the browser does on a SECOND visit under three caching policies. Run: node cache-policies.js (needs Playwright)
// The header values and their meaning are in Chapter 1 (HTTP caching). This file measures what they cost.
const { serve, launch, table } = require('./lib');

const BODY = 'console.log("app");' + '/*' + 'x'.repeat(100_000) + '*/';              // about 100 KB of JavaScript
const policies = {
  none: { headers: {}, note: 'no caching headers at all' },
  validate: { headers: { 'Cache-Control': 'no-cache', ETag: '"v1"' }, note: 'store it, but ask the server every time' },
  immutable: { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, note: 'fingerprinted file: never ask again' },
};

(async () => {
  const log = [];                                                      // every request the SERVER saw
  const srv = await serve((req, res) => {
    const p = req.url.split('?')[0];
    if (p === '/') { res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }); return res.end(Object.keys(policies).map((k) => `<script src="/${k}.js"></script>`).join('')); }
    const k = p.slice(1, -3);
    if (policies[k]) {
      const h = policies[k].headers;
      if (h.ETag && req.headers['if-none-match'] === h.ETag) { log.push({ k, status: 304 }); res.writeHead(304, h); return res.end(); }
      log.push({ k, status: 200 });
      res.writeHead(200, { 'Content-Type': 'text/javascript', ...h }); return res.end(BODY);
    }
    res.writeHead(404); res.end();
  });
  const browser = await launch();
  const ctx = await browser.newContext();                              // one context = one cache for both visits
  const page = await ctx.newPage();
  await page.goto(srv.url + '/', { waitUntil: 'networkidle' });
  const first = log.splice(0);                                         // visit 1 requests
  await page.goto(srv.url + '/', { waitUntil: 'networkidle' });         // visit 2: a normal navigation, the cache is used
  const second = log.splice(0);
  const rows = [['policy', 'visit 1', 'visit 2: server sees', 'visit 2: bytes over the network', 'meaning']];
  for (const k of Object.keys(policies)) {
    const s = second.filter((e) => e.k === k);
    const kb = s.some((e) => e.status === 200) ? '~100 KB' : s.length ? '~0 KB (headers only)' : '0 KB';
    rows.push([k, `${first.filter((e) => e.k === k).length} request, 200`, s.length ? `${s.length} request, ${s[0].status}` : 'nothing', kb, policies[k].note]);
  }
  table(rows);
  console.log('\nimmutable removes the round trip entirely. validate keeps a round trip but saves the bytes. none pays full price every time.');
  await browser.close(); srv.close();
})();
