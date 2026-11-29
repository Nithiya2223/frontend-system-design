// lazy-images.js: loading="lazy" on below-the-fold images. Run: node lazy-images.js (needs Playwright)
const { serve, launch, makePng, round, table } = require('./lib');

const IMAGES = 30;
const html = (attrs) => `<!doctype html><meta charset="utf-8"><style>img{display:block;width:600px;height:600px;margin:60px 0}</style>
<h1>Gallery</h1>${Array.from({ length: IMAGES }, (_, i) => `<img src="/img-${i}.png" width="600" height="600" alt="photo ${i}" ${i === 0 ? '' : attrs}>`).join('\n')}`;

(async () => {
  const png = makePng(300, 200);                                      // about 180 KB of data per image (it is stretched to 600x600 by CSS)
  const srv = await serve((req, res) => {
    const p = req.url.split('?')[0];
    if (p === '/eager' || p === '/lazy') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(html(p === '/lazy' ? 'loading="lazy" decoding="async"' : '')); }
    if (/^\/img-\d+\.png$/.test(p)) { res.writeHead(200, { 'Content-Type': 'image/png' }); return res.end(png); }
    res.writeHead(404); res.end();
  });
  const browser = await launch();
  const rows = [['version', 'images requested at load', 'image bytes at load', 'after scrolling to the bottom']];
  for (const v of ['eager', 'lazy']) {
    const page = await (await browser.newContext({ viewport: { width: 800, height: 700 } })).newPage();
    const pending = []; page.on('response', (r) => { if (r.url().includes('/img-')) pending.push(r.body().then((b) => b.length)); });
    const total = async () => { const sizes = await Promise.all(pending); return { count: sizes.length, bytes: sizes.reduce((a, b) => a + b, 0) }; };
    await page.goto(`${srv.url}/${v}`, { waitUntil: 'networkidle' });
    const first = await total();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(1500);
    const after = await total();
    rows.push([v, `${first.count} of ${IMAGES}`, `${round(first.bytes / 1024)} KB`, `${after.count} images, ${round(after.bytes / 1024)} KB`]);
  }
  table(rows);
  console.log('\nThe first image stays eager on purpose: it is the likely LCP element, and lazy-loading it would delay the page.');
  await browser.close(); srv.close();
})();
