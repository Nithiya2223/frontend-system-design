// safe-storage.js: a wrapper that makes localStorage safe to use. Run: node safe-storage.js (Node only: it tests with a fake storage)
// Problems it handles: private mode or full quota (setItem throws), corrupt JSON, old data from a previous release, and expiry.
function createStore(storage, { prefix = 'app:', version = 1 } = {}) {
  const memory = new Map();                                                  // fallback when storage is unavailable
  return {
    set(key, value, { ttlMs } = {}) {
      const record = JSON.stringify({ v: version, exp: ttlMs ? Date.now() + ttlMs : null, data: value });
      try { storage.setItem(prefix + key, record); memory.delete(key); return true; }
      catch { memory.set(key, value); return false; }                        // QuotaExceededError or storage blocked: keep it in memory
    },
    get(key, fallback = null) {
      if (memory.has(key)) return memory.get(key);
      try {
        const raw = storage.getItem(prefix + key); if (raw === null) return fallback;
        const r = JSON.parse(raw);
        if (r.v !== version || (r.exp && r.exp < Date.now())) { storage.removeItem(prefix + key); return fallback; }   // old version or expired
        return r.data;
      } catch { try { storage.removeItem(prefix + key); } catch {} return fallback; }                             // corrupt: drop it
    },
  };
}
module.exports = { createStore };

if (require.main === module) {
  const data = new Map(); let full = false;
  const fake = { getItem: (k) => data.get(k) ?? null, removeItem: (k) => data.delete(k),
    setItem: (k, v) => { if (full) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; } data.set(k, v); } };
  const s = createStore(fake);
  s.set('theme', 'dark'); console.log('normal write          :', s.get('theme'));
  s.set('flash', 'sale!', { ttlMs: 50 }); setTimeout(() => console.log('after the 50 ms TTL    :', s.get('flash', 'expired, default used')), 80);
  data.set('app:cart', '{"v":1,"data":[1,2'); console.log('corrupt JSON          :', s.get('cart', 'default'), '(and the bad entry was removed:', !data.has('app:cart') + ')');
  data.set('app:old', JSON.stringify({ v: 0, data: 'from an older release' })); console.log('old version           :', s.get('old', 'default'));
  full = true; console.log('storage full, set()   :', s.set('draft', 'text'), '-> get still works from memory:', s.get('draft'));
}
