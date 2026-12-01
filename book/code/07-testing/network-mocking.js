// network-mocking.js: test every state of a data-driven screen by controlling the network. Run: node network-mocking.js (needs Playwright)
// page.route plays the role that Mock Service Worker (MSW) plays in a unit test: the app really calls fetch, and the answer is ours.
const { launch, serve } = require('./lib');
const appHtml = (urlBug) => `<!doctype html><html lang="en"><title>Orders</title><body><h1>Orders</h1><div id="view" role="region" aria-label="Orders">Loading...</div>
<script>
  window.api = { getOrders: async () => { const r = await fetch('${urlBug ? '/api/order' : '/api/orders'}'); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); } };
  window.renderOrders = async () => { const v = document.getElementById('view');
    try { const orders = await api.getOrders(); v.innerHTML = orders.length ? '<ul>' + orders.map((o) => '<li>Order ' + o.id + '</li>').join('') + '</ul>' : '<p>No orders yet.</p>'; }
    catch (e) { v.innerHTML = '<p role="alert">Could not load orders. Please try again.</p>'; } };
  renderOrders();
</script>`;

(async () => {
  const srv = await serve((req, res) => { res.writeHead(req.url.startsWith('/api/') ? 404 : 200, { 'Content-Type': 'text/html' }); res.end(req.url.startsWith('/api/') ? 'no such route' : appHtml(srv.bug)); });
  const browser = await launch(); const rows = [];
  const scenarios = [
    ['success: 2 orders', (r) => r.fulfill({ json: [{ id: 1 }, { id: 2 }] }), (p) => p.getByRole('listitem').count().then((n) => n === 2)],
    ['empty list', (r) => r.fulfill({ json: [] }), (p) => p.getByText('No orders yet.').isVisible()],
    ['server error 500', (r) => r.fulfill({ status: 500, body: 'boom' }), (p) => p.getByRole('alert').isVisible()],
    ['network failure', (r) => r.abort('connectionrefused'), (p) => p.getByRole('alert').isVisible()],
    ['invalid JSON in a 200', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '<html>' }), (p) => p.getByRole('alert').isVisible()],
  ];
  for (const [name, handler, check] of scenarios) {
    const p = await (await browser.newContext()).newPage(); await p.route('**/api/orders', handler); await p.goto(srv.url);
    await p.waitForTimeout(100); rows.push([name, (await check(p)) ? 'screen is correct' : 'WRONG']); await p.close();
  }
  // a slow answer: the loading state must be visible while we wait. We hold the response until we have looked.
  const p = await (await browser.newContext()).newPage(); let release; const gate = new Promise((r) => { release = r; });
  await p.route('**/api/orders', async (r) => { await gate; await r.fulfill({ json: [{ id: 1 }] }); }); await p.goto(srv.url);
  const loading = (await p.getByRole('region').textContent()).includes('Loading'); release(); await p.getByRole('listitem').waitFor();
  rows.push(['slow answer: loading shown first', loading ? 'screen is correct' : 'WRONG']); await p.close();
  console.log('state                               result'); rows.forEach(([n, r]) => console.log(n.padEnd(36) + r));

  // MOCKING AT TWO LEVELS. The app has a typo in the URL (/api/order). Which test notices?
  srv.bug = true;
  const q = await (await browser.newContext()).newPage(); await q.goto(srv.url); await q.waitForTimeout(100);
  await q.evaluate(async () => { api.getOrders = async () => [{ id: 1 }]; await renderOrders(); });             // level 1: the test replaces the API function
  const viaFunction = await q.getByRole('listitem').count();
  const r = await (await browser.newContext()).newPage(); await r.route('**/api/orders', (route) => route.fulfill({ json: [{ id: 1 }] })); await r.goto(srv.url); await r.waitForTimeout(150);
  const viaNetwork = await r.getByRole('listitem').count();                                                    // level 2: the app really calls fetch
  console.log(`\nURL typo in the app (/api/order instead of /api/orders):`);
  console.log(`  mock the API function : test ${viaFunction === 1 ? 'passes (the bug is missed: the test replaced the code that has it)' : 'fails'}`);
  console.log(`  mock the network      : test ${viaNetwork === 1 ? 'passes' : 'FAILS (the request never matched, so the screen showed an error: bug found)'}`);
  await browser.close(); srv.close();
})();
