// test-levels.js: the SAME feature (apply a coupon in a cart) tested at three levels, against code with a seeded bug of each kind.
// Run: node test-levels.js (needs Playwright). It shows which level catches which bug, and what each level costs in time.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { launch, serve, median, table } = require('./lib');
const cartSource = fs.readFileSync(path.join(__dirname, 'cart.js'), 'utf8');

const bugs = {                                                  // each variant changes ONE thing
  none: {}, logic: { logic: true }, wiring: { wiring: true }, integration: { integration: true },
};
const loadCart = (b) => { const m = { exports: {} }; vm.runInNewContext(b.logic ? cartSource.replace('subtotal >= 50', 'subtotal > 50') : cartSource, { module: m, exports: m.exports, Number, Math, RangeError }); return m.exports; };
const items = [{ price: 25, qty: 2 }];                           // subtotal 50: exactly on the discount boundary

// ---- the user interface, shared by the component test and the end-to-end test ------------------------------------------------------
// mode "local": the page computes the total itself. mode "server": the page asks the server, like the real app.
const page = (b, mode) => `<!doctype html><html lang="en"><title>Cart</title><body>
  <label>Coupon <input id="coupon"></label> <button type="button" id="apply">Apply</button> <p id="total" role="status">Total: -</p>
  <script>
    const module = { exports: {} }; ${b.logic ? cartSource.replace('subtotal >= 50', 'subtotal > 50') : cartSource}
    const items = ${JSON.stringify(items)};
    const field = document.getElementById(${JSON.stringify(b.wiring ? 'coupn' : 'coupon')});         // wiring bug: a typo in the element id
    document.getElementById('apply').addEventListener('click', async () => {
      const code = field ? field.value : undefined;
      ${mode === 'local'
        ? "const s = module.exports.cartSummary(items, code); document.getElementById('total').textContent = 'Total: ' + s.total.toFixed(2);"
        : "const r = await fetch('/api/quote?code=' + encodeURIComponent(code || '')); const s = await r.json(); document.getElementById('total').textContent = 'Total: ' + Number(s.total).toFixed(2);"}
    });
  </script>`;

const levels = {
  unit: async (b) => { const s = loadCart(b).cartSummary(items, 'SAVE10'); return s.total === 50.99; },
  component: async (b, browser) => {
    const p = await (await browser.newContext()).newPage(); await p.setContent(page(b, 'local'));
    await p.getByLabel('Coupon').fill('SAVE10'); await p.getByRole('button', { name: 'Apply' }).click();
    const ok = (await p.getByRole('status').textContent()) === 'Total: 50.99'; await p.close(); return ok;
  },
  e2e: async (b, browser) => {
    const cart = loadCart(b);
    const srv = await serve((req, res) => {                                                           // a real HTTP server with a real endpoint
      const u = new URL(req.url, 'http://x');
      if (u.pathname === '/api/quote') { const s = cart.cartSummary(items, u.searchParams.get('code') || undefined); const body = b.integration ? { total_amount: s.total } : { total: s.total }; res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(body)); }
      res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(page(b, 'server'));
    });
    const p = await (await browser.newContext()).newPage(); await p.goto(srv.url);
    await p.getByLabel('Coupon').fill('SAVE10'); await p.getByRole('button', { name: 'Apply' }).click();
    await p.waitForTimeout(150); const ok = (await p.getByRole('status').textContent()) === 'Total: 50.99'; await p.close(); srv.close(); return ok;
  },
};

(async () => {
  const browser = await launch();
  const rows = [['seeded bug', 'unit test', 'component test', 'end-to-end test']];
  for (const [name, b] of Object.entries(bugs)) rows.push([name === 'none' ? 'none (correct code)' : `${name} bug`, ...await Promise.all(Object.values(levels).map(async (f) => ((await f(b, browser)) ? 'pass' : 'FAIL')))]);
  table(rows);
  console.log('\nlogic = the discount boundary is wrong. wiring = the button reads a mistyped element id. integration = the server answers with another field name.');
  const cost = [['level', 'median time per test']];
  for (const [name, f] of Object.entries(levels)) { const ts = []; for (let i = 0; i < 9; i += 1) { const t = process.hrtime.bigint(); await f(bugs.none, browser); ts.push(Number(process.hrtime.bigint() - t) / 1e6); } cost.push([name, `${median(ts).toFixed(1)} ms`]); }
  console.log(''); table(cost);
  await browser.close();
})();
