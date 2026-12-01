// selectors.js: four ways to find the same button, before and after a harmless refactor. Run: node selectors.js (needs Playwright)
// Playwright's getByRole and getByLabel follow the same idea as Testing Library: find things the way a USER or assistive technology does.
const { launch } = require('./lib');
const before = `<main><h1>Profile</h1><div class="actions"><button class="btn btn-primary" data-testid="save-btn">Save changes</button><button class="btn">Cancel</button></div></main>`;
const after = `<main><h1>Profile</h1><section><div class="Layout_row__x7"><button class="Button_root__a91 Button_filled__c2" data-test="save">Save changes</button><button class="Button_root__a91">Cancel</button></div><p>Last saved today</p></section></main>`;
// The refactor: new CSS-module class names, a new wrapper element, a renamed test id attribute, an extra paragraph. The user sees the same button.

const finders = [
  ['CSS class       .btn-primary', (p) => p.locator('.btn-primary')],
  ['CSS path        main > div > button:nth-child(1)', (p) => p.locator('main > div > button:nth-child(1)')],
  ['test id         data-testid="save-btn"', (p) => p.getByTestId('save-btn')],
  ['role and name   button "Save changes"', (p) => p.getByRole('button', { name: 'Save changes' })],
];
(async () => {
  const browser = await launch(); const page = await (await browser.newContext()).newPage();
  const result = {};
  for (const [label, html] of [['before refactor', before], ['after refactor', after]]) {
    await page.setContent(`<!doctype html><html lang="en"><title>t</title><body>${html}`);
    for (const [name, find] of finders) (result[name] ||= {})[label] = await find(page).count();
  }
  console.log('finder'.padEnd(52) + 'before'.padEnd(10) + 'after');
  for (const [name, r] of Object.entries(result)) console.log(name.padEnd(52) + (r['before refactor'] === 1 ? 'found' : 'MISSING').padEnd(10) + (r['after refactor'] === 1 ? 'found' : 'MISSING'));
  console.log('\nOnly the role and name finder survives. It also breaks when it SHOULD: if the button loses its label, or stops being a real button, the user is affected too.');
  await browser.close();
})();
