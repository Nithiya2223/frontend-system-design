// semantic-vs-div.js: a clickable div against a real <button>, driven only with the keyboard. Run: node semantic-vs-div.js (needs Playwright)
const { launch, tabOrder } = require('./lib');
const html = (kind) => `<!doctype html><html lang="en"><title>t</title><body>
  <p id="out">clicks: 0</p>
  ${kind === 'div'
    ? '<div id="b" class="btn" onclick="window.n++, out.textContent = `clicks: ${n}`" style="padding:8px;border:1px solid #000;display:inline-block">Buy now</div>'
    : '<button id="b" type="button" onclick="window.n++, out.textContent = `clicks: ${n}`">Buy now</button>'}
  <script>window.n = 0;</script>`;

(async () => {
  const browser = await launch();
  const rows = [['version', 'reachable with Tab', 'Enter key', 'Space key', 'role announced', 'activations by mouse']];
  for (const kind of ['div', 'button']) {
    const page = await (await browser.newContext()).newPage(); await page.setContent(html(kind));
    const focus = await tabOrder(page, 1);
    const reachable = focus[0] !== '(page)';
    await page.keyboard.press('Enter'); const afterEnter = await page.evaluate(() => window.n);
    await page.keyboard.press('Space'); const afterSpace = await page.evaluate(() => window.n) - afterEnter;
    await page.click('#b'); const byMouse = (await page.evaluate(() => window.n)) - afterEnter - afterSpace;
    const role = await page.locator('#b').evaluate(async (e) => (e.getAttribute('role') || (e.tagName === 'BUTTON' ? 'button' : 'none (generic text)')));
    rows.push([kind, reachable ? 'yes' : 'NO', afterEnter ? 'works' : 'does nothing', afterSpace ? 'works' : 'does nothing', role, byMouse]);
    await page.close();
  }
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  rows.forEach((r) => console.log(r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()));
  console.log('\nThe mouse works for both. Only the real button works for people who use a keyboard, a switch device or voice control ("click Buy now").');
  await browser.close();
})();
