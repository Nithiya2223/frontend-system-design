// cache-algorithms.js: hit rate of FIFO, LRU and LFU on the same request stream. Run: node cache-algorithms.js (Node only)
// A cache holds 100 entries. 10,000 requests: a few popular keys are asked for often, and midway a one-off scan
// (300 keys read once, like a crawler or an export) passes through.
class FIFO {                                            // evict the OLDEST ENTRY, ignoring use
  constructor(n) { this.n = n; this.m = new Map(); }
  get(k) { return this.m.get(k); }
  set(k, v) { if (!this.m.has(k) && this.m.size >= this.n) this.m.delete(this.m.keys().next().value); this.m.set(k, v); }
}
class LRU extends FIFO {                                // evict the LEAST RECENTLY USED: a Map keeps insertion order
  get(k) { if (!this.m.has(k)) return undefined; const v = this.m.get(k); this.m.delete(k); this.m.set(k, v); return v; }
}
class LFU {                                             // evict the LEAST FREQUENTLY USED (ties: oldest)
  constructor(n) { this.n = n; this.m = new Map(); this.uses = new Map(); }
  get(k) { if (!this.m.has(k)) return undefined; this.uses.set(k, this.uses.get(k) + 1); return this.m.get(k); }
  set(k, v) {
    if (!this.m.has(k) && this.m.size >= this.n) {
      let victim, low = Infinity;
      for (const [key, c] of this.uses) if (c < low) { low = c; victim = key; }
      this.m.delete(victim); this.uses.delete(victim);
    }
    this.m.set(k, v); this.uses.set(k, (this.uses.get(k) || 0) + 1);
  }
}

let seed = 42; const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const popular = () => `p${Math.floor(rand() ** 3 * 400)}`;      // skewed: low numbers are asked for far more often
const stream = [];
for (let i = 0; i < 10000; i += 1) stream.push(i >= 4000 && i < 4300 ? `scan${i}` : popular());

console.log('cache size 100, 10,000 requests, 400 popular keys plus a scan of 300 one-off keys');
for (const [name, Cache] of [['FIFO', FIFO], ['LRU', LRU], ['LFU', LFU]]) {
  const c = new Cache(100); let hits = 0, afterScan = 0, afterScanHits = 0;
  stream.forEach((k, i) => {
    const hit = c.get(k) !== undefined;
    if (hit) hits += 1; else c.set(k, true);
    if (i >= 4300 && i < 4800) { afterScan += 1; if (hit) afterScanHits += 1; }
  });
  console.log(`${name.padEnd(5)} overall hit rate ${(hits / 100).toFixed(1)}%   just after the scan ${(afterScanHits / afterScan * 100).toFixed(1)}%`);
}
