// persist-store.js: save state to storage, and bring it back ("rehydrate") safely. Run: node persist-store.js (Node only)
// The fake storage behaves like localStorage: strings only, and it may contain old or damaged data.
const storage = new Map(); const fake = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) };
const VERSION = 2;
const migrations = { 1: ({ dark, ...rest }) => ({ ...rest, theme: dark ? 'dark' : 'light' }) };   // v1 had a boolean "dark", v2 has "theme"

function load(key, defaults) {
  try {
    const raw = fake.getItem(key); if (!raw) return defaults;
    let { v, state } = JSON.parse(raw);
    while (v < VERSION) { state = migrations[v](state); v += 1; }                                // run each migration in order
    return { ...defaults, ...state };                                                            // new fields get their defaults
  } catch { return defaults; }                                                                   // damaged JSON must not break startup
}
const save = (key, state, keys) => fake.setItem(key, JSON.stringify({ v: VERSION, state: Object.fromEntries(keys.map((k) => [k, state[k]])) }));

const defaults = { theme: 'light', cart: [], sessionToken: null };
storage.set('app', JSON.stringify({ v: 1, state: { dark: true, cart: ['shoe'] } }));          // data saved by an older release
console.log('v1 data  ->', load('app', defaults));
storage.set('app', '{"v":2,"state":{"theme":');                                                // truncated write
console.log('damaged  ->', load('app', defaults));
const s = { theme: 'dark', cart: ['shoe', 'sock'], sessionToken: 'secret' };
save('app', s, ['theme', 'cart']);                                                             // an allowlist: the token is NOT persisted
console.log('saved    ->', storage.get('app'));
