// combobox-test.js: drive combobox.js with the keyboard and read the accessibility tree. Run: node combobox-test.js (needs Playwright)
const fs = require('fs'), path = require('path');
const { launch, axNodes } = require('./lib');
const lib = fs.readFileSync(path.join(__dirname, 'combobox.js'), 'utf8');
(async () => {
  const browser = await launch(); const page = await (await browser.newContext()).newPage();
  await page.setContent(`<!doctype html><html lang="en"><title>t</title><body>
    <label for="city">City</label>
    <input id="city" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="cities" autocomplete="off">
    <ul id="cities" role="listbox" aria-label="Cities" hidden></ul>
    <div id="msg" role="status" aria-live="polite" style="position:absolute;left:-999px"></div><button>Next field</button>
    <script>${lib}; makeCombobox({ input: city, list: cities, status: msg, items: ['Chennai', 'Chandigarh', 'Mumbai', 'Madurai', 'Delhi'] });</script>`);
  const state = async (label) => {
    const s = await page.evaluate(() => ({ exp: city.getAttribute('aria-expanded'), ad: city.getAttribute('aria-activedescendant'), val: city.value, msg: msg.textContent,
      sel: [...document.querySelectorAll('[role=option]')].filter((o) => o.getAttribute('aria-selected') === 'true').map((o) => o.textContent).join(), focus: document.activeElement.id }));
    console.log(`${label.padEnd(18)} expanded=${String(s.exp).padEnd(5)} highlighted=${(s.sel || '-').padEnd(10)} input="${s.val}" focus=${s.focus.padEnd(5)} announced: ${s.msg || '-'}`);
  };
  await page.focus('#city'); await state('focus input');
  await page.keyboard.type('ch'); await state('type "ch"');
  await page.keyboard.press('ArrowDown'); await state('ArrowDown');
  await page.keyboard.press('ArrowDown'); await state('ArrowDown');
  await page.keyboard.press('ArrowUp'); await state('ArrowUp');
  await page.keyboard.press('Escape'); await state('Escape (closes)');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await state('Enter selects');
  const node = (await axNodes(page)).find((n) => n.role === 'combobox');
  console.log('\nwhat a screen reader gets for the field: role =', node.role + ', name =', JSON.stringify(node.name) + ', expanded =', node.props.expanded, ', has popup =', node.props.hasPopup);
  await browser.close();
})();
