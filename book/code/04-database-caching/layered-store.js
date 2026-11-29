// layered-store.js: the read path of a feed app: memory, then local database (IndexedDB), then network. Run: node layered-store.js
// Latencies are simulated: memory 0 ms, IndexedDB 8 ms, network 150 ms. The network can be switched off.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const net = { online: true, calls: 0, async get() { this.calls += 1; await sleep(150); if (!this.online) throw new Error('offline'); return { items: ['post A', 'post B'], at: Date.now() }; } };
const idb = new Map();                                                         // stands in for IndexedDB
const idbGet = async (k) => { await sleep(8); return idb.get(k); };
const idbSet = async (k, v) => { await sleep(8); idb.set(k, v); };
const memory = new Map();

// Stale-while-revalidate over three layers: answer from the nearest layer that has data, refresh from the network behind it.
async function loadFeed(onData) {
  const t0 = Date.now(); const emit = (data, from) => onData({ ...data, from, ms: Date.now() - t0 });
  if (memory.has('feed')) emit(memory.get('feed'), 'memory');
  else { const saved = await idbGet('feed'); if (saved) { memory.set('feed', saved); emit(saved, 'indexeddb'); } }
  try {
    const fresh = await net.get(); memory.set('feed', fresh); await idbSet('feed', fresh); emit(fresh, 'network');
  } catch { if (!memory.has('feed')) emit({ items: [] }, 'none'); }
}
(async () => {
  const log = (label) => (d) => console.log(`${label.padEnd(26)} first content from ${d.from.padEnd(10)} after ${String(d.ms).padStart(3)} ms`);
  await loadFeed(log('cold start'));
  memory.clear();     await loadFeed(log('reopen the app (new tab)'));
  await loadFeed(log('navigate back (in memory)'));
  memory.clear(); net.online = false; await loadFeed(log('offline, local data exists'));
  idb.clear(); memory.clear();        await loadFeed(log('offline, nothing saved'));
  console.log('network calls made:', net.calls);
})();
