// layout-shift.js: Cumulative Layout Shift from images, late content and fonts, and the fix for each. Run: node layout-shift.js
const { serve, delayed, launch, makePng, table, round } = require('./lib');

const png = makePng(400, 200);
const base = `<!doctype html><meta charset="utf-8"><style>body{font:18px sans-serif;margin:0} .box{width:400px} article{padding:8px}</style>`;
const para = (n) => `<p>Paragraph ${n}. The text the reader started reading. It should not jump while they read it, so the page must not move.</p>`;
const article = `<article><h2>Article title</h2>${[1, 2, 3, 4, 5, 6].map(para).join('')}</article>`;
const pages = {
  // 1. An image with no reserved space: when it arrives (after 500 ms) everything below it moves down.
  imgBad: `${base}<div class="box"><img src="/photo.png" alt="photo"></div>${article}`,
  imgGood: `${base}<div class="box"><img src="/photo.png" width="400" height="200" style="width:100%;height:auto" alt="photo"></div>${article}`,   // the browser reserves 400x200
  // 2. A banner injected by script above the content, with no reserved space.
  bannerBad: `${base}<div id="slot"></div>${article}<script>setTimeout(() => { document.getElementById('slot').innerHTML = '<div style="height:160px;background:#cb9">Promo banner</div>'; }, 400);</script>`,
  bannerGood: `${base}<div id="slot" style="min-height:160px"></div>${article}<script>setTimeout(() => { document.getElementById('slot').innerHTML = '<div style="height:160px;background:#cb9">Promo banner</div>'; }, 400);</script>`,
};

(async () => {
  const srv = await serve((req, res) => {
    const p = req.url.split('?')[0];
    if (pages[p.slice(1)]) { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(pages[p.slice(1)]); }
    if (p === '/photo.png') return delayed(500, () => { res.writeHead(200, { 'Content-Type': 'image/png' }); res.end(png); });
    res.writeHead(404); res.end();
  });
  const browser = await launch();
  const labels = { imgBad: 'image without width/height', imgGood: 'image with width and height', bannerBad: 'late banner, no space reserved', bannerGood: 'late banner, min-height reserved' };
  const rows = [['case', 'CLS', 'rating']];
  for (const key of Object.keys(pages)) {
    const page = await (await browser.newContext({ viewport: { width: 800, height: 600 } })).newPage();
    await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await page.goto(`${srv.url}/${key}`, { waitUntil: 'load' }); await page.waitForTimeout(1000);
    const cls = await page.evaluate(() => window.__cls);
    rows.push([labels[key], round(cls, 3), cls <= 0.1 ? 'good' : cls <= 0.25 ? 'needs improvement' : 'poor']);
  }
  table(rows);
  console.log('\nFix pattern: give every image, video, iframe and ad slot its size (width/height or aspect-ratio) before the content arrives.');
  await browser.close(); srv.close();
})();
