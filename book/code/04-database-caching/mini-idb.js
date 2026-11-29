// mini-idb.js: a 25-line promise wrapper for IndexedDB, in the spirit of the "idb" library. Plain browser JavaScript.
// IndexedDB's own API uses events and request objects. A wrapper turns each request into a promise.
const wrap = (req) => new Promise((ok, fail) => { req.onsuccess = () => ok(req.result); req.onerror = () => fail(req.error); });

function openDB(name, version, upgrade) {
  return new Promise((ok, fail) => {
    const req = indexedDB.open(name, version);
    req.onupgradeneeded = (e) => upgrade(req.result, e.oldVersion, req.transaction);   // the ONLY place stores and indexes may change
    req.onsuccess = () => ok(api(req.result));
    req.onerror = () => fail(req.error);
  });
}
function api(db) {
  const store = (name, mode = 'readonly') => db.transaction(name, mode).objectStore(name);
  return {
    raw: db, close: () => db.close(),
    get: (s, key) => wrap(store(s).get(key)),
    getAll: (s, range) => wrap(store(s).getAll(range)),
    getAllFromIndex: (s, index, range) => wrap(store(s).index(index).getAll(range)),
    count: (s) => wrap(store(s).count()),
    put: (s, value) => wrap(store(s, 'readwrite').put(value)),
    delete: (s, key) => wrap(store(s, 'readwrite').delete(key)),
    // Several operations in ONE transaction: all succeed, or (if fn throws or aborts) none do.
    tx: (stores, fn) => new Promise((ok, fail) => {
      const t = db.transaction(stores, 'readwrite');
      t.oncomplete = () => ok(); t.onerror = () => fail(t.error); t.onabort = () => fail(t.error || new Error('aborted'));
      try { fn(t); } catch (e) { t.abort(); fail(e); }
    }),
  };
}
