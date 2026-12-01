// visual-diff.js: visual regression testing by comparing screenshots. Run: node visual-diff.js (needs Playwright)
// The "baseline" is the approved screenshot. Each scenario renders a changed page and compares it.
const { launch, table } = require('./lib');
const { decode, diff } = require('./png-diff');
const card = ({ color = '#0b57d0', margin = 0, title = 'Trail Shoe', stamp = 'Updated 10:41' } = {}) => `<!doctype html><html lang="en"><title>t</title>
  <style>body{font:16px sans-serif;margin:16px} h2{margin:${margin}px 0 8px} .buy{background:${color};color:#fff;border:0;padding:10px 18px;border-radius:6px} .stamp{color:#555;font-size:12px}</style>
  <h2>${title}</h2><p>Light, grippy, made for wet trails. 89 dollars.</p><button class="buy">Add to cart</button><p class="stamp" id="stamp">${stamp}</p>`;
(async () => {
  const browser = await launch(); const page = await (await browser.newContext({ viewport: { width: 420, height: 220 } })).newPage();
  const shot = async (html, opts = {}) => { await page.setContent(html); return decode(await page.screenshot({ animations: 'disabled', ...opts })); };
  const baseline = await shot(card());
  const rows = [['scenario', 'tolerance 0', 'tolerance 8 (per channel)', 'verdict']];
  const compare = async (name, html, verdict, opts) => { const img = await shot(html, opts); const a = diff(baseline, img, 0), b = diff(baseline, img, 8);
    rows.push([name, `${a.changed} px (${a.percent.toFixed(2)}%)`, `${b.changed} px (${b.percent.toFixed(2)}%)`, verdict]); };
  await compare('same page rendered again', card(), 'should pass');
  await compare('button colour #0b57d0 to #0b58d1 (invisible)', card({ color: '#0b58d1' }), 'should pass: a tolerance hides it');
  await compare('button colour changed to #d93025 (red)', card({ color: '#d93025' }), 'should FAIL: a real change');
  await compare('heading moved down by 2 px', card({ margin: 18 }), 'should FAIL: layout shift');
  await compare('heading text changed', card({ title: 'Trail Shoe 2' }), 'should FAIL: content change');
  await compare('timestamp changed (dynamic data)', card({ stamp: 'Updated 10:42' }), 'false alarm: mask the timestamp');
  const masked = await shot(card({ stamp: 'Updated 10:42' }), { mask: [page.locator('#stamp')] });
  const maskedBase = await shot(card(), { mask: [page.locator('#stamp')] });
  rows.push(['  same change with the timestamp masked', `${diff(maskedBase, masked, 0).changed} px`, `${diff(maskedBase, masked, 8).changed} px`, 'passes: the region is ignored']);
  table(rows);
  console.log('\nA zero tolerance flags anything, including changes nobody can see. A small tolerance absorbs anti-aliasing and rounding noise. Mask or freeze anything that changes by itself: dates, ads, random data, animations.');
  console.log('Baselines are only valid for the SAME browser, operating system and fonts: run visual tests in one pinned environment, such as a container.');
  await browser.close();
})();
