// reflow-zoom.js: zoom, text size and touch target tests. Run: node reflow-zoom.js (needs Playwright)
// WCAG 1.4.10 Reflow: at 400% zoom a 1280 px wide window is 320 CSS px wide. Content must not need sideways scrolling. Target size 2.5.8 (WCAG 2.2): 24 x 24 CSS px.
const { launch } = require('./lib');
const rigid = `<style>.wrap{width:900px}.row{display:flex}.col{width:300px;padding:8px}</style><div class="wrap"><h1>Prices</h1><div class="row"><div class="col">One</div><div class="col">Two</div><div class="col">Three</div></div></div>
  <button style="width:16px;height:16px;font-size:8px">x</button><button style="font-size:11px;height:18px">Edit</button><p style="height:28px;overflow:hidden;font-size:14px">This line of text sits in a fixed 28 pixel box so larger text will be cut off by the box.</p>`;
const fluid = `<style>.wrap{max-width:60rem}.row{display:flex;flex-wrap:wrap}.col{flex:1 1 12rem;padding:8px}button{min-width:44px;min-height:44px}p{min-height:28px}</style><div class="wrap"><h1>Prices</h1><div class="row"><div class="col">One</div><div class="col">Two</div><div class="col">Three</div></div></div>
  <button>x</button><button>Edit</button><p style="font-size:14px">This line of text sits in a flexible box so larger text pushes the box taller.</p>`;
(async () => {
  const browser = await launch(); const rows = [['layout', 'sideways scroll at 320 px (400% zoom)', 'text cut off at 200% size', 'buttons under 24 x 24 px']];
  for (const [name, html] of [['A. fixed widths and heights', rigid], ['B. fluid, wraps, min sizes', fluid]]) {
    const page = await (await browser.newContext({ viewport: { width: 320, height: 640 } })).newPage();
    await page.setContent(`<!doctype html><html lang="en"><title>t</title><body style="margin:8px">${html}`);
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    await page.addStyleTag({ content: 'html{font-size:200%}p{font-size:200% !important}' });                  // simulate text resize to 200%
    const cut = await page.evaluate(() => { const p = document.querySelector('p'); return p.scrollHeight > p.clientHeight + 1; });
    const small = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width < 24 || r.height < 24; }).length);
    rows.push([name, scroll ? 'YES (fails 1.4.10)' : 'no', cut ? 'YES (fails 1.4.4)' : 'no', small]);
    await page.close();
  }
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  rows.forEach((r) => console.log(r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()));
  await browser.close();
})();
