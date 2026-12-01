// live-regions.js: checks the markup contract that makes announcements work. Run: node live-regions.js (needs Playwright)
// IMPORTANT: Playwright cannot hear a screen reader. This verifies the conditions (the region exists first, its politeness, the text changes).
// Whether it is spoken, and in what order, must be checked with a real screen reader (see the testing section).
const fs = require('fs'), path = require('path');
const { launch } = require('./lib');
const lib = fs.readFileSync(path.join(__dirname, 'announcer.js'), 'utf8');
(async () => {
  const browser = await launch(); const page = await (await browser.newContext()).newPage();
  await page.setContent(`<!doctype html><html lang="en"><title>t</title><body><button id="add">Add to cart</button><script>${lib}; window.say = createAnnouncer();</script>`);
  const info = await page.evaluate(() => [...document.querySelectorAll('[aria-live]')].map((e) => `${e.getAttribute('aria-live')} (atomic ${e.getAttribute('aria-atomic')})`));
  console.log('regions present BEFORE any announcement:', info.join(', '));
  const seen = []; await page.exposeFunction('record', (t) => seen.push(t));
  await page.evaluate(() => { document.querySelectorAll('[aria-live]').forEach((el) => new MutationObserver(() => el.textContent && record(`${el.getAttribute('aria-live')}: "${el.textContent.trim()}"`)).observe(el, { childList: true, characterData: true, subtree: true })); });
  await page.evaluate(() => { say('Added to cart. 3 items.'); say('Added to cart. 3 items.'); });         // the same message twice
  await page.waitForTimeout(300);
  await page.evaluate(() => say('Payment failed. Check your card details.', 'assertive')); await page.waitForTimeout(150);
  console.log('text changes a screen reader would be asked to speak:'); seen.forEach((s) => console.log('  ', s));
  console.log('\npolite waits for the user to finish what they are hearing. assertive interrupts. Use assertive only for errors that block the user.');
  await browser.close();
})();
