// cache-keys.js: cache keys, prefix invalidation, and why offset pagination breaks a cache. Run: node cache-keys.js
const hash = (key) => JSON.stringify(key, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
console.log('same key, different property order:', hash(['todos', { status: 'open', page: 1 }]) === hash(['todos', { page: 1, status: 'open' }]));

const cache = new Map();
const set = (key, v) => cache.set(hash(key), v);
set(['todos', { page: 1 }], 'p1'); set(['todos', { page: 2 }], 'p2'); set(['todos', 7], 'todo 7'); set(['user', 1], 'asha');
const invalidate = (prefix) => { const p = hash(prefix).slice(0, -1); for (const k of [...cache.keys()]) if (k.startsWith(p)) cache.delete(k); };
invalidate(['todos']);                                                       // a mutation: drop everything under "todos"
console.log('after invalidate(["todos"]) the cache has:', [...cache.keys()].join(' '));

// Offset pagination: page 2 = items 5..9 of a list that changes. A new item arrives after page 1 was cached.
let list = Array.from({ length: 12 }, (_, i) => 12 - i);                    // newest first: 12, 11, ... 1
const byOffset = (offset) => list.slice(offset, offset + 5);
const byCursor = (after) => { const i = after === null ? 0 : list.indexOf(after) + 1; return list.slice(i, i + 5); };
const pageA1 = byOffset(0), cursorA1 = byCursor(null);
list = [13, ...list];                                                        // one new item is inserted at the top
const pageA2 = byOffset(5), cursorA2 = byCursor(cursorA1.at(-1));
console.log('\noffset pages:', JSON.stringify(pageA1), JSON.stringify(pageA2), ' <- item', pageA1.filter((x) => pageA2.includes(x)).join(','), 'appears twice');
console.log('cursor pages:', JSON.stringify(cursorA1), JSON.stringify(cursorA2), ' <- no duplicate');
