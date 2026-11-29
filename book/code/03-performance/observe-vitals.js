// observe-vitals.js: measure LCP, CLS, long tasks, a click's responsiveness and Navigation Timing with PerformanceObserver.
// Run: node observe-vitals.js     (needs Playwright). The same observers work in any page, and the web-vitals library
// wraps them with the edge cases handled (back/forward cache, hidden tabs, final values).
const { serve, delayed, launch, round, table, makePng } = require('./lib');

const svg = (w, h, fill) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${fill}"/></svg>`;
const html = `<!doctype html><meta charset="utf-8"><title>Vitals demo</title>
<style>body{margin:0;font:18px sans-serif} #hero{display:block;width:600px;height:240px}</style>
<img id="hero" src="/hero.png" width="600" height="240" alt="hero">          <!-- the likely LCP element, served slowly -->
<p id="intro">Short paragraph under the hero.</p>
<div id="slot"></div>
<article id="after"><h2>Product details</h2><p>This whole block moves down when the late banner above it appears.</p><p>More content that the reader was already looking at.</p><p>And a third paragraph, so a large part of the screen shifts.</p></article>
<button id="buy">Buy</button>
<script>
  // A late, undimensioned image: it pushes the paragraph below it down (a layout shift).
  setTimeout(() => { document.getElementById('slot').innerHTML = '<img src="/late.svg" alt="late banner">'; }, 700);
  // A click handler that blocks the main thread for about 250 ms (bad for INP).
  document.getElementById('buy').addEventListener('click', () => { const end = performance.now() + 250; while (performance.now() < end) {} });
</script>`;

const collector = () => {                                              // runs INSIDE the page, before any other script
  window.__vitals = { lcp: null, cls: 0, longTasks: [], maxEvent: 0 };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__vitals.lcp = { time: e.startTime, id: e.element?.id || e.element?.tagName, size: e.size }; })
    .observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__vitals.cls += e.value; })
    .observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__vitals.longTasks.push(Math.round(e.duration)); })
    .observe({ type: 'longtask', buffered: true });
  // Event Timing: duration of each interaction (input delay + handlers + time to next paint). The worst one approximates INP.
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__vitals.maxEvent = Math.max(window.__vitals.maxEvent, e.duration); })
    .observe({ type: 'event', durationThreshold: 16, buffered: true });
};

(async () => {
  const srv = await serve((req, res) => {
    const p = req.url.split('?')[0];
    if (p === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(html); }
    if (p === '/hero.png') return delayed(400, () => { res.writeHead(200, { 'Content-Type': 'image/png' }); res.end(makePng(600, 240)); });   // slow, detailed image
    if (p === '/late.svg') return delayed(100, () => { res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); res.end(svg(800, 160, '#cb9')); });
    res.writeHead(404); res.end();
  });
  const browser = await launch();
  const page = await (await browser.newContext()).newPage();
  await page.addInitScript(collector);
  await page.goto(srv.url, { waitUntil: 'load' });
  await page.waitForTimeout(1200);                                    // let the late image arrive
  await page.click('#buy');
  await page.waitForTimeout(500);
  const v = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    return { ...window.__vitals, nav: { ttfb: n.responseStart, domContentLoaded: n.domContentLoadedEventEnd, load: n.loadEventEnd },
             fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime };
  });
  table([['metric', 'value', 'good if', 'how it was measured'],
    ['TTFB', `${round(v.nav.ttfb)} ms`, '<= 800 ms', 'Navigation Timing: responseStart'],
    ['FCP', `${round(v.fcp)} ms`, '<= 1800 ms', 'paint entry'],
    ['LCP', `${round(v.lcp.time)} ms (${v.lcp.id})`, '<= 2500 ms', 'largest-contentful-paint observer'],
    ['CLS', round(v.cls, 3), '<= 0.1', 'layout-shift entries (no recent input)'],
    ['worst interaction', `${round(v.maxEvent)} ms`, 'INP <= 200 ms', 'Event Timing, the worst of this session'],
    ['long tasks', v.longTasks.join(', ') + ' ms', 'none above 50 ms', 'longtask observer (blocks the main thread)']]);
  await browser.close(); srv.close();
})();
