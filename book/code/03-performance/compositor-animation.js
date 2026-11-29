// compositor-animation.js: animating "left" re-runs layout every frame, animating "transform" does not.
// Run: node compositor-animation.js (needs Playwright). We count how many times the browser ran layout during 1 second.
const { serve, launch, round, table } = require('./lib');

const page = (prop) => `<!doctype html><style>
  .box{position:absolute;top:20px;left:0;width:80px;height:80px;background:#468;will-change:${prop === 'transform' ? 'transform' : 'auto'}}
  ${prop === 'left' ? '@keyframes move{from{left:0}to{left:400px}}' : '@keyframes move{from{transform:translateX(0)}to{transform:translateX(400px)}}'}
  .box{animation:move 1s linear infinite alternate}
</style><div class="box"></div>${'<p>Other content on the page that layout has to consider.</p>'.repeat(300)}`;

(async () => {
  const srv = await serve((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(page(req.url.includes('left') ? 'left' : 'transform')); });
  const browser = await launch();
  const rows = [['animated property', 'layouts run in 1 s', 'style recalculations in 1 s', 'runs on']];
  for (const prop of ['left', 'transform']) {
    const page = await (await browser.newContext()).newPage();
    const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
    await page.goto(`${srv.url}/?${prop}`); await page.waitForTimeout(500);
    const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const a = await m(); await page.waitForTimeout(1000); const b = await m();
    rows.push([prop === 'left' ? 'left (layout property)' : 'transform', round(b.LayoutCount - a.LayoutCount), round(b.RecalcStyleCount - a.RecalcStyleCount), prop === 'left' ? 'main thread, every frame' : 'compositor thread']);
  }
  table(rows);
  console.log('\nOnly transform and opacity can be animated without layout or paint. Everything else (width, height, top, left, margin) costs main-thread time on every frame.');
  await browser.close(); srv.close();
})();
