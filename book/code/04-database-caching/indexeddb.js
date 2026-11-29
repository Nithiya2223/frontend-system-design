// indexeddb.js: stores, indexes, transactions, range queries and a version migration, in a real browser.
// Run: node indexeddb.js (needs Playwright). Uses mini-idb.js from this folder.
const fs = require('fs'), path = require('path');
const { serve, launch, round, table } = require('./lib');
const lib = fs.readFileSync(path.join(__dirname, 'mini-idb.js'), 'utf8');

(async () => {
  const srv = await serve((req, res) => {
    if (req.url === '/mini-idb.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(lib); }
    res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>t</title><script src="/mini-idb.js"></script>');
  });
  const browser = await launch(); const page = await (await browser.newContext()).newPage(); await page.goto(srv.url);

  const out = await page.evaluate(async () => {
    const r = {}; const t = async (fn) => { const s = performance.now(); const v = await fn(); return [performance.now() - s, v]; };
    // ---- version 1: one object store with a key path and one index ---------------------------------------------------
    let db = await openDB('shop', 1, (db) => {
      const s = db.createObjectStore('orders', { keyPath: 'id' });
      s.createIndex('byStatus', 'status');
    });
    const rows = Array.from({ length: 10000 }, (_, i) => ({ id: i, status: i % 4 === 0 ? 'open' : 'closed', total: i % 500, note: 'order ' + i }));
    [r.insert] = await t(() => db.tx('orders', (tx) => rows.forEach((x) => tx.objectStore('orders').put(x))));      // one transaction, 10,000 writes
    [r.indexQuery, r.open] = await t(async () => (await db.getAllFromIndex('orders', 'byStatus', 'open')).length);       // uses the index
    // the same question against a localStorage-style blob: parse everything, then filter
    localStorage.setItem('orders', JSON.stringify(rows));
    [r.scan, r.openScan] = await t(async () => JSON.parse(localStorage.getItem('orders')).filter((x) => x.status === 'open').length);
    localStorage.clear();

    // ---- where IndexedDB wins: size, and not blocking the page -----------------------------------------------------
    const big = Array.from({ length: 200000 }, (_, i) => ({ id: i, status: 'open', total: i % 500, note: 'order number ' + i }));   // about 20 MB as JSON
    const worstGap = async (fn) => { let last = performance.now(), worst = 0; const id = setInterval(() => { const n = performance.now(); worst = Math.max(worst, n - last); last = n; }, 5);
      try { await fn(); } catch (e) { r.lastError = e.name; } clearInterval(id); return worst; };
    r.lsError = null; r.lsGap = await worstGap(async () => { try { localStorage.setItem('big', JSON.stringify(big)); } catch (e) { r.lsError = e.name; } });
    localStorage.clear();
    const bigDb = await openDB('big', 1, (d) => d.createObjectStore('rows', { keyPath: 'id' }));
    r.idbGap = await worstGap(() => bigDb.tx('rows', (tx) => big.forEach((x) => tx.objectStore('rows').put(x))));
    r.idbCount = await bigDb.count('rows');
    // The calls are async but the copying of each object (structured clone) runs on YOUR thread. Write in batches and yield between them.
    r.idbBatchGap = await worstGap(async () => { for (let i = 0; i < big.length; i += 2000) {
      await bigDb.tx('rows', (tx) => big.slice(i, i + 2000).forEach((x) => tx.objectStore('rows').put({ ...x, v: 2 })));
      await new Promise((ok) => setTimeout(ok)); } });
    bigDb.close(); indexedDB.deleteDatabase('big');

    // ---- transactions are atomic ---------------------------------------------------------------------------------------
    const before = await db.count('orders');
    try { await db.tx('orders', (tx) => { tx.objectStore('orders').put({ id: 20001, status: 'open', total: 1 }); tx.objectStore('orders').put({ id: 20002, status: 'open', total: 1 }); throw new Error('payment failed'); }); }
    catch (e) { r.rolledBack = e.message; }
    r.countAfterFail = (await db.count('orders')) - before;                      // 0: neither write was kept
    db.close();

    // ---- version 2: a MIGRATION. Add an index and rewrite old records. onupgradeneeded gets oldVersion. -----------
    let seen;
    db = await openDB('shop', 2, (db, oldVersion, tx) => {
      seen = oldVersion;
      if (oldVersion < 2) {
        const s = tx.objectStore('orders');
        s.createIndex('byTotal', 'total');
        s.openCursor().onsuccess = (e) => { const c = e.target.result; if (c) { c.update({ ...c.value, currency: 'INR' }); c.continue(); } };
      }
    });
    r.oldVersion = seen;
    r.sample = await db.get('orders', 7);
    r.range = (await db.getAllFromIndex('orders', 'byTotal', IDBKeyRange.bound(100, 102))).length;
    db.close(); await new Promise((ok) => { indexedDB.deleteDatabase('shop').onsuccess = ok; });
    return r;
  });
  table([['10,000 orders', 'time (ms)', 'result'],
    ['insert in one transaction', round(out.insert), 'async, the page stays responsive'],
    ['index query: status = open', round(out.indexQuery, 1), `${out.open} rows, only matching records are read`],
    ['localStorage blob: parse + filter', round(out.scan, 1), `${out.openScan} rows, whole blob parsed (small data: this is fast)`]]);
  console.log(`\n200,000 rows (about 20 MB): localStorage -> ${out.lsError} (longest frozen moment while trying: ${round(out.lsGap)} ms)`);
  console.log(`                           IndexedDB    -> stored ${out.idbCount} rows (longest frozen moment: ${round(out.idbGap)} ms, one big loop)`);
  console.log(`                           IndexedDB    -> same rows in batches of 2,000 (longest frozen moment: ${round(out.idbBatchGap)} ms)`);
  console.log('\natomic transaction : threw "' + out.rolledBack + '", records kept from the failed transaction:', out.countAfterFail);
  console.log('migration          : upgrade ran with oldVersion =', out.oldVersion, ' record 7 is now', JSON.stringify(out.sample));
  console.log('range query        : total between 100 and 102 ->', out.range, 'rows via the new index');
  await browser.close(); srv.close();
})();
