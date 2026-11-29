// consent-gate.js: load analytics only after the user agrees. Browser code; the gate logic also runs in Node.
// Run: node consent-gate.js
// Principles: nothing optional runs before consent, "reject" is as easy as "accept", the choice is stored and can be
// changed, and every optional script is registered under a purpose.
const STORAGE_KEY = 'consent.v1';
const scripts = {                                                    // purpose -> scripts that may load for it
  analytics: ['https://stats.example.com/tag.js'],
  marketing: ['https://ads.example.com/pixel.js'],
};

function createConsentManager(storage, loadScript) {
  const read = () => { try { return JSON.parse(storage.getItem(STORAGE_KEY)) || { analytics: false, marketing: false }; } catch { return { analytics: false, marketing: false }; } };
  const loaded = new Set();
  const apply = () => {
    const c = read();
    for (const [purpose, urls] of Object.entries(scripts)) {
      if (c[purpose]) urls.forEach((u) => { if (!loaded.has(u)) { loaded.add(u); loadScript(u); } });
    }
  };
  return {
    state: read,
    set(choice) { storage.setItem(STORAGE_KEY, JSON.stringify({ ...choice, at: new Date().toISOString() })); apply(); },  // the "at" supports audit logs
    withdraw() { storage.setItem(STORAGE_KEY, JSON.stringify({ analytics: false, marketing: false })); },                 // already-loaded scripts need a page reload
    apply,
  };
}
module.exports = { createConsentManager };

if (require.main === module) {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const injected = [];
  const consent = createConsentManager(storage, (u) => injected.push(u));
  consent.apply();                                                   // first visit: nothing is stored, so nothing loads
  console.log('before consent:', injected);
  consent.set({ analytics: true, marketing: false });
  console.log('after "analytics only":', injected);
}
