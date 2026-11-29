// resource-hints.js: <link rel="preload"> for a resource the browser would otherwise discover late. Run: node resource-hints.js (needs Playwright)
// The hero image is requested by JavaScript AFTER a config file arrives (a dependency chain, common in single-page apps).
const { serve, delayed, repeat, median, round, table, makePng } = require('./lib');

const png = makePng(500, 260);                                           // detailed pixels, so Chrome treats it as an LCP candidate
const app = `fetch('/config.json').then(r => r.json()).then(c => { const i = new Image(); i.id = 'hero'; i.width = 500; i.height = 260; i.src = c.hero; document.body.append(i); });`;
const pages = {
  late: `<!doctype html><meta charset="utf-8"><body><script src="/app.js"></script>`,
  preload: `<!doctype html><meta charset="utf-8"><link rel="preload" as="image" href="/hero.png" fetchpriority="high"><body><script src="/app.js"></script>`,
};

(async () => {
  const srv = await serve((req, res) => {
    const p = req.url.split('?')[0];
    if (pages[p.slice(1)]) { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(pages[p.slice(1)]); }
    if (p === '/app.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(app); }
    if (p === '/config.json') return delayed(300, () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"hero":"/hero.png"}'); });   // the slow API call
    if (p === '/hero.png') return delayed(150, () => { res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }); res.end(png); });
    res.writeHead(404); res.end();
  });
  const rows = [['version', 'image request starts (ms)', 'LCP (ms)', 'why']];
  for (const [key, why] of [['late', 'found only after config.json finishes'], ['preload', 'found in the HTML head, fetched in parallel']]) {
    const runs = await repeat(3, async (page) => {
      await page.addInitScript(() => { window.__lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); });
      await page.goto(`${srv.url}/${key}`, { waitUntil: 'load' }); await page.waitForSelector('#hero'); await page.waitForFunction(() => document.getElementById('hero').complete); await page.waitForTimeout(400);
      return page.evaluate(() => ({ start: performance.getEntriesByType('resource').find((e) => e.name.endsWith('/hero.png'))?.startTime, lcp: window.__lcp }));
    });
    rows.push([key === 'late' ? 'no hint' : 'with preload', round(median(runs.map((r) => r.start))), round(median(runs.map((r) => r.lcp))), why]);
  }
  table(rows);
  console.log('\nBetter still: put the image in the HTML (<img src>) so the preload scanner finds it, and keep preload for what only JS or CSS reveals.');
  console.log('Use preload sparingly: every preload competes for bandwidth with something else. Preload the LCP image and critical fonts, not everything.');
  srv.close();
})();
