// swr-cache.js: stale-while-revalidate for data, in 30 lines. The idea behind SWR and TanStack Query. Run: node swr-cache.js
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function createSwrCache({ fetcher, freshMs }) {
  const store = new Map();                                    // key -> { value, at }
  const inflight = new Map();                                 // key -> Promise (one request shared by every caller: deduplication)
  const load = (key) => {
    if (!inflight.has(key)) {
      inflight.set(key, fetcher(key).then((value) => { store.set(key, { value, at: Date.now() }); return value; }).finally(() => inflight.delete(key)));
    }
    return inflight.get(key);
  };
  return async function get(key, onUpdate) {
    const hit = store.get(key);
    if (!hit) return { value: await load(key), source: 'network (cold)' };                    // nothing to show yet: wait
    if (Date.now() - hit.at < freshMs) return { value: hit.value, source: 'cache (fresh)' };   // fresh enough: do nothing
    load(key).then(onUpdate);                                                                  // stale: refresh in the background...
    return { value: hit.value, source: 'cache (stale), refreshing' };                          // ...and answer immediately
  };
}

(async () => {
  let version = 0, calls = 0;
  const get = createSwrCache({ freshMs: 200, fetcher: async () => { calls += 1; await sleep(150); version += 1; return `v${version}`; } });
  const show = async (label) => { const t = Date.now(); const r = await get('profile', (v) => console.log(`    ... background refresh delivered ${v}`)); console.log(`${label.padEnd(26)} ${String(Date.now() - t).padStart(3)} ms  ${r.value}  from ${r.source}`); };
  await show('1st call');
  await show('2nd call, right away');
  await sleep(250);
  await show('3rd call, after it went stale');
  await sleep(200);
  await show('4th call');
  console.log(`\nnetwork calls: ${calls}. After the first load the user never waits for the network.`);
})();
