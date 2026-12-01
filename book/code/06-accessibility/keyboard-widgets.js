// keyboard-widgets.js: a tab list built two ways, a skip link, and a keyboard trap check. Run: node keyboard-widgets.js (needs Playwright)
// Uses tabs-widget.js from this folder.
const fs = require('fs'), path = require('path');
const { launch, tabOrder, describeFocus } = require('./lib');
const lib = fs.readFileSync(path.join(__dirname, 'tabs-widget.js'), 'utf8');
const links = Array.from({ length: 8 }, (_, i) => `<a href="#l${i}">Menu link ${i + 1}</a>`).join('');
const naive = `<div id="tabs"><div>${['One', 'Two', 'Three', 'Four'].map((n) => `<button>${n}</button>`).join('')}</div></div><button id="after">After the tabs</button>`;   // every tab is a Tab stop
const roving = `<div id="tabs"><div role="tablist" aria-label="Product info">
  ${['One', 'Two', 'Three', 'Four'].map((n, i) => `<button role="tab" id="t${i}" aria-controls="p${i}" aria-selected="false" tabindex="-1">${n}</button>`).join('')}</div>
  ${[0, 1, 2, 3].map((i) => `<div role="tabpanel" id="p${i}" aria-labelledby="t${i}" tabindex="0">Panel ${i + 1}</div>`).join('')}</div><button id="after">After the tabs</button><script>${lib}; makeTabs(document.getElementById('tabs'));</script>`;
(async () => {
  const browser = await launch(); const page = await (await browser.newContext()).newPage();
  const base = (body) => `<!doctype html><html lang="en"><title>t</title><body>${body}`;

  await page.setContent(base(naive)); await page.keyboard.press('Tab');
  let n = 0; for (let i = 0; i < 6; i += 1) { await page.keyboard.press('Tab'); if ((await describeFocus(page)).includes('After')) break; n += 1; }
  console.log(`A. four buttons, no roving tabindex: Tab presses to get past the tabs: ${n + 2} (every tab is a stop)`);

  await page.setContent(base(roving)); const t = await tabOrder(page, 3);
  console.log(`B. roving tabindex: Tab order is  ${t.join('  ->  ')}`);
  await page.focus('#t0'); const trace = [];
  for (const key of ['ArrowRight', 'ArrowRight', 'End', 'ArrowRight', 'Home', 'ArrowLeft']) { await page.keyboard.press(key); trace.push(`${key} -> tab ${await page.evaluate(() => document.activeElement.id.replace('t', '')) * 1 + 1}`); }
  console.log('   arrow keys inside the list:', trace.join(', '));
  const state = await page.evaluate(() => [...document.querySelectorAll('[role=tab]')].map((e) => `${e.id}:${e.getAttribute('aria-selected')}/${e.tabIndex}`).join(' '));
  console.log('   selected/tabindex per tab :', state);

  // Skip link: the first Tab stop lets keyboard users jump over the menu. It is hidden until focused.
  const skip = `<style>.skip{position:absolute;left:-999px}.skip:focus{left:8px;top:8px;background:#fff;padding:6px}</style><a class="skip" href="#main">Skip to main content</a><nav>${links}</nav><main id="main" tabindex="-1"><h1>Title</h1><button id="first">First control</button></main>`;
  await page.setContent(base(skip)); await page.keyboard.press('Tab'); const first = await describeFocus(page);
  await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); const after = await describeFocus(page);
  console.log(`\nC. skip link: first Tab -> ${first}; after Enter, next Tab -> ${after} (8 menu links skipped)`);

  // Keyboard trap check: press Tab many times and make sure focus can leave a widget. A trap repeats the same elements forever.
  const trap = `<button id="a">A</button><div id="w" tabindex="0">Widget</div><button id="z">Z</button><script>document.getElementById('w').addEventListener('keydown',(e)=>{ if(e.key==='Tab'){ e.preventDefault(); } })</script>`;
  await page.setContent(base(trap)); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); const seen = new Set();
  for (let i = 0; i < 5; i += 1) { await page.keyboard.press('Tab'); seen.add(await describeFocus(page)); }
  console.log(`D. keyboard trap: 5 more Tab presses landed on ${seen.size} distinct element(s): ${[...seen].join(', ')}  <- focus cannot leave the widget (fails WCAG 2.1.2)`);
  await browser.close();
})();
