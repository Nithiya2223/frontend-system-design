// rendering-patterns/measure.js: load each pattern in a real browser and time what the user sees.
// Run: node rendering-patterns/measure.js (needs Playwright). Delays are simulated (database 300 ms, app bundle 200 ms) on localhost, so the
// absolute numbers are small. The ORDER and the gaps are what matter. On a real network every number gets larger.
const { handle, build, DB_MS, SHELL_JS_MS } = require('./server');
const { serve, repeat, median, round, table, paintTime } = require('../lib');

(async () => {
  await build();
  const srv = await serve((req, res) => { handle(req, res).catch(() => { res.writeHead(500); res.end(); }); });
  const patterns = [['csr', 'CSR  client-side rendering'], ['ssr', 'SSR  server-side rendering'], ['ssg', 'SSG  static generation'], ['isr', 'ISR  incremental regeneration'], ['stream', 'Streaming SSR'], ['islands', 'Islands (SSR + one script)']];
  const rows = [['pattern', 'TTFB', 'first contentful paint', 'product name visible', 'reviews visible', 'JS needed for content']];
  for (const [key, label] of patterns) {
    if (key === 'isr') await fetch(`${srv.url}/isr`);                            // warm the ISR cache, like a page that was already generated
    const runs = await repeat(3, async (page) => {
      await page.addInitScript(() => {
        window.__t = {};
        const watch = (id, name) => new MutationObserver((_, o) => { if (document.getElementById(id)) { window.__t[name] = performance.now(); o.disconnect(); } }).observe(document, { childList: true, subtree: true });
        document.addEventListener('DOMContentLoaded', () => {}); watch('name', 'name'); watch('reviews', 'reviews');
      });
      await page.goto(`${srv.url}/${key}`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__t.reviews, null, { timeout: 8000 });
      const fp = await paintTime(page);                                    // first contentful paint: the first text or image on screen
      return page.evaluate((fp) => ({ ttfb: performance.getEntriesByType('navigation')[0].responseStart, fp, name: window.__t.name, reviews: window.__t.reviews }), fp);
    });
    const m = (k) => round(median(runs.map((r) => r[k])));
    rows.push([label, m('ttfb'), m('fp'), m('name'), m('reviews'), key === 'csr' ? 'yes (all of it)' : key === 'islands' ? 'only the button' : key === 'stream' ? 'a tiny inline swap' : 'no']);
  }
  table(rows);
  console.log(`\nTimes in ms from navigation start. Simulated: data takes ${DB_MS} ms, the CSR bundle ${SHELL_JS_MS} ms. Results are medians of 3 runs on localhost.`);
  console.log('CSR shows an empty shell first, then pays bundle + API calls in sequence. SSR waits for the data before sending anything.');
  console.log('SSG and ISR answer from a prepared page. Streaming shows the page at once and fills the slow part in later.');
  srv.close();
})();
