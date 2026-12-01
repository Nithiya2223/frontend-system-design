// flaky-e2e.js: two classic causes of flaky end-to-end tests, run 30 times each, and their fixes. Run: node flaky-e2e.js (needs Playwright)
const { launch, serve, table } = require('./lib');
let seed = 4; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);

(async () => {
  let cart = [];                                                                    // server state, shared by every test that uses this server
  const srv = await serve((req, res) => {
    const u = req.url.split('?')[0], json = (o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (u === '/api/data') return setTimeout(() => json({ text: 'Loaded' }), 20 + rnd() * 380);          // a slow, uneven backend: 20 to 400 ms
    if (u === '/api/cart/add') { cart.push('item'); return json(cart); }
    if (u === '/api/cart') return json(cart);
    if (u === '/api/reset') { cart = []; return json(cart); }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`<!doctype html><html lang="en"><title>t</title><body><button id="load">Load</button><p id="out"></p>
      <script>load.onclick = async () => { const r = await fetch('/api/data'); out.textContent = (await r.json()).text; };</script>`);
  });
  const browser = await launch(); const RUNS = 30; const rows = [['test style', `failures in ${RUNS} runs`, 'why']];

  // CAUSE 1: timing. The test guesses how long the app needs. The fix: wait for the thing you expect (Playwright does it in assertions and actions).
  const guess = async () => { const p = await (await browser.newContext()).newPage(); await p.goto(srv.url); await p.click('#load'); await p.waitForTimeout(200);
    const t = await p.locator('#out').textContent(); await p.close(); return t === 'Loaded'; };                         // fixed sleep, then read once
  const waits = async () => { const p = await (await browser.newContext()).newPage(); await p.goto(srv.url); await p.click('#load');
    const ok = await p.getByText('Loaded').waitFor({ timeout: 2000 }).then(() => true, () => false); await p.close(); return ok; };   // wait for the condition
  for (const [name, fn, why] of [['fixed sleep of 200 ms, then check', guess, 'the backend takes 20 to 400 ms, so the sleep is sometimes too short'], ['wait until "Loaded" appears (web-first)', waits, 'waits exactly as long as needed, up to a limit']]) {
    let fails = 0; for (let i = 0; i < RUNS; i += 1) if (!(await fn())) fails += 1; rows.push([name, fails, why]);
  }

  // CAUSE 2: shared state. Tests pass alone and fail in a different order. The fix: every test starts from a known state.
  const addItem = async () => { await fetch(srv.url + '/api/cart/add'); return true; };
  const cartEmpty = async () => (await (await fetch(srv.url + '/api/cart')).json()).length === 0;
  const order = (shared) => async () => { await fetch(srv.url + '/api/reset');                  // each RUN starts on a fresh server
    const tests = rnd() < 0.5 ? [addItem, cartEmpty] : [cartEmpty, addItem];                    // the runner may use any order, or run in parallel
    let ok = true; for (const t of tests) { if (!shared) await fetch(srv.url + '/api/reset'); const r = await t(); if (t === cartEmpty && !r) ok = false; } return ok; };
  for (const [name, shared, why] of [['"cart is empty" test sharing server state', true, 'passes only if it runs before the "add item" test'], ['same, with a reset before every test', false, 'each test creates the state it needs']]) {
    let fails = 0; for (let i = 0; i < RUNS; i += 1) if (!(await order(shared)())) fails += 1; rows.push([name, fails, why]);
  }
  table(rows);
  console.log('\nFlaky means: the same code gives different results. The two causes above (guessing time, sharing state) explain most of them. Others: animations, random data, real clocks, third-party services.');
  await browser.close(); srv.close();
})();
