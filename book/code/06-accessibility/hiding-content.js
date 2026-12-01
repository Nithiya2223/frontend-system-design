// hiding-content.js: eight ways to hide content, and who can still reach it. Run: node hiding-content.js (needs Playwright)
// For each technique we ask four questions: is it SEEN, is it in the accessibility tree (HEARD), can the Tab key reach a link inside it, does it take space.
const { launch } = require('./lib');
const css = `.vh{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}`;
const variants = [
  ['display: none', '<div style="display:none">'], ['visibility: hidden', '<div style="visibility:hidden">'], ['hidden attribute', '<div hidden>'],
  ['aria-hidden="true"', '<div aria-hidden="true">'], ['visually-hidden class', '<div class="vh">'], ['opacity: 0', '<div style="opacity:0">'],
  ['moved off-screen (left: -9999px)', '<div style="position:absolute;left:-9999px">'], ['inert attribute', '<div inert>'],
];
(async () => {
  const browser = await launch(); const page = await (await browser.newContext()).newPage();
  const rows = [['technique', 'seen', 'heard (in tree)', 'Tab reaches link', 'takes space', 'use it for']];
  const uses = { 'display: none': 'content nobody should get', 'visibility: hidden': 'same, keeps its space', 'hidden attribute': 'same as display: none', 'aria-hidden="true"': 'decoration only. NEVER on focusable content',
    'visually-hidden class': 'text for screen readers only', 'opacity: 0': 'fade animations, not hiding', 'moved off-screen (left: -9999px)': 'old trick, use the class', 'inert attribute': 'disable a region (behind a modal)' };
  for (const [name, open] of variants) {
    await page.setContent(`<!doctype html><html lang="en"><title>t</title><style>${css}</style><body><a id="first" href="#">first</a>${open}<p>Secret text</p><a id="inner" href="#">inner link</a></div><a id="last" href="#">last</a>`);
    const seen = await page.evaluate(() => { const p = document.querySelector('p'); const r = p.getBoundingClientRect(); const s = getComputedStyle(p); const box = p.parentElement;
      return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && getComputedStyle(box).opacity !== '0' && r.left > -100 && getComputedStyle(box).display !== 'none'; });
    const heard = (await page.locator('body').ariaSnapshot()).includes('Secret text');
    const tab = []; for (let i = 0; i < 3; i += 1) { await page.keyboard.press('Tab'); tab.push(await page.evaluate(() => document.activeElement.id)); }
    const space = await page.evaluate(() => { const b = document.querySelector('p').parentElement; return b.getBoundingClientRect().height > 2 && getComputedStyle(b).display !== 'none'; });
    rows.push([name, seen ? 'yes' : 'no', heard ? 'yes' : 'no', tab.includes('inner') ? 'YES' : 'no', space ? 'yes' : 'no', uses[name]]);
    await page.evaluate(() => document.activeElement.blur());
  }
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  rows.forEach((r) => console.log(r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()));
  console.log('\nTwo traps: opacity:0 and off-screen text are INVISIBLE but still read aloud and still focusable. aria-hidden="true" is silent but a link inside is still focusable, so a keyboard user lands on something the screen reader never announces.');
  await browser.close();
})();
