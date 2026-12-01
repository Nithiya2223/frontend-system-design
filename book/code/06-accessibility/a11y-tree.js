// a11y-tree.js: the same screen written with divs and with semantic HTML, and what a screen reader is told about each.
// Run: node a11y-tree.js (needs Playwright). We read Chrome's accessibility tree, which is what NVDA, JAWS and VoiceOver consume.
const { launch, axNodes } = require('./lib');

const divSoup = `<div class="header"><div class="logo">Shop</div>
  <div class="nav"><span class="link" onclick="go()">Home</span><span class="link" onclick="go()">Cart</span></div></div>
<div class="content"><div class="title">Trail Shoe</div>
  <img src="shoe.png"><div class="price">89</div>
  <div class="btn" onclick="buy()">Add to cart</div>
  <div><input type="text" placeholder="Search"></div></div>
<div class="footer">Contact us</div>`;

const semantic = `<header><a href="/" aria-label="Shop home">Shop</a>
  <nav aria-label="Main"><ul><li><a href="/">Home</a></li><li><a href="/cart">Cart</a></li></ul></nav></header>
<main><h1>Trail Shoe</h1>
  <img src="shoe.png" alt="Blue trail running shoe, side view"><p>Price: <data value="89">89 dollars</data></p>
  <button type="button">Add to cart</button>
  <label>Search <input type="search"></label></main>
<footer><a href="/contact">Contact us</a></footer>`;

(async () => {
  const browser = await launch(); const page = await (await browser.newContext()).newPage();
  const show = async (title, html) => {
    await page.setContent(`<!doctype html><html lang="en"><title>Shop</title><body>${html}</body></html>`);
    console.log(`\n${title}\n${'-'.repeat(title.length)}`);
    console.log(await page.locator('body').ariaSnapshot());
    const nodes = (await axNodes(page)).filter((n) => !['RootWebArea', 'generic', 'none', 'LabelText', 'ListMarker'].includes(n.role));
    const roles = nodes.reduce((m, n) => ({ ...m, [n.role]: (m[n.role] || 0) + 1 }), {});
    console.log('roles a screen reader can use to navigate:', JSON.stringify(roles));
    const focusable = await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.tabIndex >= 0).length);
    console.log('elements reachable with the Tab key     :', focusable);
  };
  await show('A. divs and spans (inaccessible)', divSoup);
  await show('B. semantic HTML (accessible)', semantic);
  await browser.close();
})();
