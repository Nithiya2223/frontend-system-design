// cache-patterns.js: cache-aside, write-through and write-back in front of a slow database. Run: node cache-patterns.js
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const makeDb = () => ({ rows: new Map([['user:1', { name: 'Asha', plan: 'free' }]]), reads: 0, writes: 0,
  async get(k) { this.reads += 1; await sleep(20); return this.rows.get(k); },
  async put(k, v) { this.writes += 1; await sleep(20); this.rows.set(k, v); } });

// Cache-aside (lazy loading): the APP checks the cache, and on a miss reads the database and fills the cache.
const cacheAside = (db, ttl = 100) => { const c = new Map();
  return { async read(k) { const e = c.get(k); if (e && e.exp > Date.now()) return e.v;
             const v = await db.get(k); c.set(k, { v, exp: Date.now() + ttl }); return v; },
           async write(k, v) { await db.put(k, v); c.delete(k); } };           // update the database, then INVALIDATE
};
// Write-through: every write goes to the cache AND the database before it returns. Reads are always warm and fresh.
const writeThrough = (db) => { const c = new Map();
  return { async read(k) { if (!c.has(k)) c.set(k, await db.get(k)); return c.get(k); },
           async write(k, v) { await db.put(k, v); c.set(k, v); } };
};
// Write-back (write-behind): write the cache only and flush to the database later. Fast writes, but a crash loses them.
const writeBack = (db) => { const c = new Map(), dirty = new Set();
  return { async read(k) { if (!c.has(k)) c.set(k, await db.get(k)); return c.get(k); },
           async write(k, v) { c.set(k, v); dirty.add(k); },
           async flush() { for (const k of dirty) await db.put(k, c.get(k)); dirty.clear(); }, pending: () => dirty.size };
};

(async () => {
  const rows = [['pattern', '100 reads', '50 writes', 'db reads', 'db writes', 'note']];
  for (const [name, make] of [['cache-aside', cacheAside], ['write-through', writeThrough], ['write-back', writeBack]]) {
    const db = makeDb(), c = make(db); const t0 = Date.now();
    for (let i = 0; i < 100; i += 1) await c.read('user:1');
    const t1 = Date.now();
    for (let i = 0; i < 50; i += 1) await c.write('user:1', { name: 'Asha', plan: `p${i}` });
    const t2 = Date.now();
    let note = 'next read after a write misses';
    if (name === 'write-through') note = 'reads always warm, writes wait for the database';
    if (name === 'write-back') { note = `${c.pending()} key not yet in the database`; }
    rows.push([name, `${t1 - t0} ms`, `${t2 - t1} ms`, db.reads, db.writes, note]);
    if (name === 'write-back') { await c.flush(); rows.push(['  ...after flush()', '', '', db.reads, db.writes, 'one write for 50 updates']); }
  }
  const out = rows.map((r) => r.map((x) => String(x))); const w = out[0].map((_, i) => Math.max(...out.map((r) => r[i].length)));
  out.forEach((r) => console.log(r.map((x, i) => x.padEnd(w[i])).join('  ').trimEnd()));

  // Stale data: someone else changes the database directly. Cache-aside keeps serving the old value until the TTL ends.
  const db = makeDb(), c = cacheAside(db, 100);
  await c.read('user:1'); await db.put('user:1', { name: 'Asha', plan: 'pro' });
  console.log('\nbehind the cache the plan is now "pro"');
  console.log('read right away       :', (await c.read('user:1')).plan, '(stale)');
  await sleep(120);
  console.log('read after the TTL    :', (await c.read('user:1')).plan, '(fresh again)');
})();
