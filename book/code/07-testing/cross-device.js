// cross-device.js: one page, four device profiles. Run: node cross-device.js (needs Playwright)
// Emulation changes the viewport, pixel ratio, touch support and user agent. It does NOT change the browser ENGINE: Safari (WebKit) and
// Firefox bugs need those engines. Playwright runs all three (see playwright.config.js). This sandbox has only Chromium installed.
const { launch, serve, table } = require('./lib');
const { devices } = require('./lib').loadPlaywright();
const html = `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>t</title>
<style>nav a{margin-right:12px}.menu-btn{display:none}@media (max-width:600px){nav a{display:none}.menu-btn{display:inline-block;min-width:44px;min-height:44px}}
@media (hover:none){.tip{display:none}}</style>
<nav><a href="#">Home</a><a href="#">Shop</a><a href="#">Help</a><button class="menu-btn" aria-label="Menu">Menu</button></nav><span class="tip">Hover for details</span>`;
(async () => {
  const srv = await serve((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(html); });
  const browser = await launch(); const rows = [['profile', 'viewport', 'pixel ratio', 'touch', 'hover input', 'menu button', 'nav links']];
  for (const [name, opts] of [['desktop', { viewport: { width: 1280, height: 720 } }], ['iPhone 13', devices['iPhone 13']], ['Pixel 7', devices['Pixel 7']], ['iPad (gen 7)', devices['iPad (gen 7)']]]) {
    const ctx = await browser.newContext(opts); const p = await ctx.newPage(); await p.goto(srv.url);
    const r = await p.evaluate(() => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio, touch: navigator.maxTouchPoints > 0, hover: matchMedia('(hover: hover)').matches }));
    rows.push([name, `${r.w} x ${r.h}`, r.dpr, r.touch ? 'yes' : 'no', r.hover ? 'yes' : 'no', (await p.getByRole('button', { name: 'Menu' }).isVisible()) ? 'shown' : 'hidden', await p.getByRole('link').locator('visible=true').count()]);
    await ctx.close();
  }
  table(rows);
  console.log('\nThe layout and input checks differ per profile. Rendering and API differences between engines (WebKit, Gecko, Blink) are not covered by emulation.');
  await browser.close(); srv.close();
})();
