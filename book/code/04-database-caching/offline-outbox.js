// offline-outbox.js: offline-first writes. Save the action locally first, send it when the network is back, and make the
// server ignore a repeated send (idempotency key). Run: node offline-outbox.js (needs Playwright)
const fs = require('fs'), path = require('path');
const { serve, launch } = require('./lib');
const lib = fs.readFileSync(path.join(__dirname, 'mini-idb.js'), 'utf8');

(async () => {
  const seen = new Set(), saved = []; let failNext = 0, arrivals = 0;
  const srv = await serve((req, res) => {
    if (req.url === '/mini-idb.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(lib); }
    if (req.method === 'POST' && req.url === '/api/todos') {
      let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => {
        const key = req.headers['idempotency-key'], todo = JSON.parse(b); arrivals += 1;
        if (!seen.has(key)) { seen.add(key); saved.push(todo.text); }                    // a repeated key is acknowledged but NOT stored again
        if (failNext > 0) { failNext -= 1; req.socket.destroy(); return; }                // the server saved it, but the answer was lost
        res.writeHead(201, { 'Content-Type': 'application/json' }); res.end('{"ok":true}');
      }); return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>t</title><script src="/mini-idb.js"></script>');
  });
  const browser = await launch(); const ctx = await browser.newContext(); const page = await ctx.newPage(); await page.goto(srv.url);
  await page.evaluate(async () => {
    window.db = await openDB('app', 1, (db) => db.createObjectStore('outbox', { keyPath: 'key' }));
    // 1. The user acts. We ALWAYS write to the outbox first, so nothing is lost if the tab closes or the network is down.
    window.addTodo = (text) => db.put('outbox', { key: crypto.randomUUID(), text, tries: 0 });
    // 2. Flush: send each item with its idempotency key; delete it only after the server confirms.
    window.flush = async () => { let sent = 0, failed = 0;
      for (const item of await db.getAll('outbox')) {
        try { const r = await fetch('/api/todos', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': item.key }, body: JSON.stringify({ text: item.text }) });
              if (!r.ok) throw new Error(r.status); await db.delete('outbox', item.key); sent += 1; }
        catch { failed += 1; }                                                          // keep it in the outbox and try again later
      } return { sent, failed, left: await db.count('outbox') }; };
  });
  await ctx.setOffline(true);
  for (const t of ['buy milk', 'call Asha', 'book tickets']) await page.evaluate((x) => addTodo(x), t);
  console.log('offline: outbox holds', await page.evaluate(() => db.count('outbox')), 'items; flush ->', JSON.stringify(await page.evaluate(() => flush())));
  await ctx.setOffline(false);
  failNext = 1;                                                                          // the first answer will be lost on the way back
  console.log('back online, 1st flush (one answer lost) ->', JSON.stringify(await page.evaluate(() => flush())));
  console.log('2nd flush                              ->', JSON.stringify(await page.evaluate(() => flush())));
  console.log(`server saw ${arrivals} requests and stored ${saved.length} todos:`, saved);
  await browser.close(); srv.close();
})();
