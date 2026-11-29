# Chapter 4 code: Database and Caching

Node 20 or newer. Run from this folder. Each demo prints a small result: what happened, with counts or timings.

```bash
npm install                         # once (installs Playwright for the browser demos)
npx playwright install chromium     # once
node cache-algorithms.js            # then any demo below
```

Browser demos start a tiny local server and drive headless Chromium. Delays are simulated, so treat timings as direction and rough size, not as promises for your machine or network.

## Node-only demos
| File | Topic | What it shows |
| --- | --- | --- |
| `cache-algorithms.js` | 4.2 | FIFO vs LRU vs LFU hit rate, including a one-off scan |
| `cache-patterns.js` | 4.2 | Cache-aside, write-through and write-back: database reads and writes, stale data |
| `relational-vs-document.js` | 4.2 | Join vs embedded document, and the cost of renaming a copied value |
| `safe-storage.js` | 4.3 | localStorage wrapper: quota errors, corrupt JSON, versions, expiry |
| `cookie-session.js` | 4.5 | A cookie-based session with a server-side store, and instant revocation |
| `normalize.js` | 4.8 | Nested API data vs normalized state, and one write updating every view |
| `etag-validation.js` | 4.9 | 200, then 304 with `If-None-Match` and `If-Modified-Since`, heuristic freshness |
| `mini-cdn.js` | 4.9 | A shared cache that obeys `s-maxage`, `private`, `Vary`, ETag and stale-while-revalidate |
| `query-cache.js` | 4.11 | Deduplication, `staleTime`, `gcTime`, invalidation |
| `optimistic-update.js` | 4.11 | Optimistic add, confirm and roll back |
| `cache-keys.js` | 4.11 | Stable keys, prefix invalidation, offset vs cursor pagination |
| `store.js` | 4.12 | Reducer, subscribers, memoized selectors |
| `persist-store.js` | 4.12 | Persisting state, versions, migration, corrupt data, allowlist |
| `url-state.js` | 4.12 | State in the URL, with validation |
| `layered-store.js` | 4.13 | Memory, IndexedDB and network read path, offline |
| `chat-cache.js` | 4.13 | Messages by id, optimistic send, reconciliation, catch-up cursor |

## Browser demos (need Playwright)
| File | Topic | What it shows |
| --- | --- | --- |
| `local-storage.js` | 4.3 | Synchronous cost, quota error, `storage` event, what an injected script can read |
| `session-storage.js` | 4.4 | Per-tab scope, reload, `window.open` copy vs `target=_blank` |
| `cookies.js` | 4.5 | Attributes in a real browser: HttpOnly, Path, Max-Age, SameSite across sites, size limit |
| `indexeddb.js` (with `mini-idb.js`) | 4.6 | Stores, indexes, atomic transactions, migration, 200,000 rows, batching |
| `offline-outbox.js` | 4.6 | Offline writes queued in IndexedDB, idempotent retry |
| `storage-quota.js` | 4.7 | `navigator.storage.estimate()` and `persist()` |
| `cache-api.js` | 4.10 | Cache API rules: key, `ignoreSearch`, what cannot be stored |
| `sw-update-flow.js` | 4.10 | Install, waiting, user-approved activate, old cache cleanup |

## Not run in the book sandbox (no network for npm)
`sw-offline-fallback.js`, `workbox-sw.js`, `workbox-build.config.js` and `idb-and-dexie.js` were syntax-checked only. `react-query-example.jsx`, `state-examples.jsx` and `signal-store.ts` were not parsed or run. Library API names are marked VERIFY in the chapter.
