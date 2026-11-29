// query-cache.js: a 40-line cache with the ideas of TanStack Query and SWR. Run: node query-cache.js (Node only)
//   staleTime : how long a result counts as FRESH (no refetch).   gcTime : how long an UNUSED entry is kept.
//   In-flight requests are shared, stale data is shown at once and refreshed in the background, invalidate() marks stale.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class QueryCache {
  constructor({ staleTime = 0, gcTime = 300 } = {}) { this.o = { staleTime, gcTime }; this.e = new Map(); }
  async fetchQuery(key, fn) {
    const e = this.e.get(key) || { data: undefined, at: 0, promise: null, stale: false, users: 0, timer: null };
    this.e.set(key, e); clearTimeout(e.timer);
    const fresh = e.data !== undefined && !e.stale && Date.now() - e.at < this.o.staleTime;
    if (!fresh && !e.promise) {                                            // not fresh and nobody is fetching: fetch once
      e.promise = fn().then((d) => { e.data = d; e.at = Date.now(); e.stale = false; }).finally(() => { e.promise = null; });
    }
    if (e.data !== undefined) return { data: e.data, status: fresh ? 'fresh' : 'stale, refreshing in background' };
    await e.promise; return { data: e.data, status: 'loaded' };
  }
  release(key) { const e = this.e.get(key); e.timer = setTimeout(() => this.e.delete(key), this.o.gcTime); }   // no observers: start the gc clock
  invalidate(key) { const e = this.e.get(key); if (e) e.stale = true; }
}

(async () => {
  let requests = 0; const api = async () => { requests += 1; await sleep(50); return { items: requests }; };
  const qc = new QueryCache({ staleTime: 100, gcTime: 300 });
  const show = async (label) => { const before = requests; const r = await qc.fetchQuery('todos', api);
    console.log(`${label.padEnd(44)} ${r.status.padEnd(34)} new requests: ${requests - before}`); };

  await Promise.all([show('component A mounts'), show('component B mounts, same moment'), show('component C mounts, same moment')]);
  await show('remount inside staleTime (fresh)');
  await sleep(120); await show('remount after staleTime (stale)');
  await sleep(60);  qc.invalidate('todos'); await show('after a mutation: invalidate');
  qc.release('todos'); await sleep(350);
  console.log(`after gcTime with no users, entry kept? ${qc.e.has('todos')}`);
  await show('next mount (cache was garbage collected)');
  console.log(`total requests: ${requests}`);
})();
