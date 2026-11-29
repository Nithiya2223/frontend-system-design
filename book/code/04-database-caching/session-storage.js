// session-storage.js: sessionStorage belongs to one TAB (strictly: one browsing context), not to the origin.
// Run: node session-storage.js (needs Playwright)
const { serve, launch } = require('./lib');
(async () => {
  const srv = await serve((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>t</title><a id="l" href="/x" target="_blank">open</a>'); });
  const browser = await launch(); const ctx = await browser.newContext();
  const read = (p) => p.evaluate(() => ({ session: sessionStorage.getItem('draft'), local: localStorage.getItem('draft') }));
  const tab1 = await ctx.newPage(); await tab1.goto(srv.url);
  await tab1.evaluate(() => { sessionStorage.setItem('draft', 'hello'); localStorage.setItem('draft', 'hello'); });
  console.log('tab 1 after writing            :', JSON.stringify(await read(tab1)));

  const tab2 = await ctx.newPage(); await tab2.goto(srv.url);                          // a second tab, same origin
  console.log('tab 2 (new tab, same origin)   :', JSON.stringify(await read(tab2)), '<- sessionStorage is separate');

  await tab1.reload();
  console.log('tab 1 after reload             :', JSON.stringify(await read(tab1)), '<- survives reload');
  await tab1.goto(srv.url + '/other');
  console.log('tab 1 after navigating same-origin:', JSON.stringify(await read(tab1)), '<- survives navigation');

  // A link with target=_blank implies rel=noopener, so the new tab starts EMPTY. window.open() without noopener COPIES it.
  const [linked] = await Promise.all([ctx.waitForEvent('page'), tab1.click('#l')]); await linked.waitForLoadState();
  console.log('tab opened by <a target=_blank>:', JSON.stringify(await read(linked)), '<- no copy (implied noopener)');
  const [child] = await Promise.all([ctx.waitForEvent('page'), tab1.evaluate(() => window.open('/y'))]); await child.waitForLoadState();
  console.log('tab opened by window.open()    :', JSON.stringify(await read(child)), '<- copied at open time');
  await child.evaluate(() => sessionStorage.setItem('draft', 'changed in child'));
  console.log('tab 1 after the child changed  :', JSON.stringify(await read(tab1)), '<- the copy is independent');

  await tab2.close();
  const tab3 = await ctx.newPage(); await tab3.goto(srv.url);
  console.log('a new tab after tab 2 closed   :', JSON.stringify(await read(tab3)), '<- closed tab data is gone');
  await browser.close(); srv.close();
})();
