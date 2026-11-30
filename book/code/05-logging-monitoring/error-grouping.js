// error-grouping.js: turn thousands of error events into a few issues, with release tags and breadcrumbs. Run: node error-grouping.js
const crypto = require('crypto');
// 1. FINGERPRINT: keep what identifies the bug, drop what varies between users: ids in messages, line numbers shift with every
//    build, hashed file names change per release. Use the error type, the normalised message and the top application frames.
function fingerprint(err) {
  const msg = err.message.replace(/\b[0-9a-f]{8,}\b/gi, '<id>').replace(/\d+/g, '<n>').replace(/"[^"]*"/g, '"<str>"');
  const frames = err.stack.split('\n').slice(1).map((l) => l.trim())
    .filter((l) => !/node_modules|vendor|chrome-extension|<anonymous>/.test(l))                      // skip libraries and extensions
    .slice(0, 2).map((l) => l.replace(/^at\s+/, '').replace(/\.[0-9a-f]{6,}\.js/g, '.js').replace(/:\d+:\d+\)?$/, ''));   // drop hashes and line:col
  return crypto.createHash('sha1').update([err.name, msg, ...frames].join('|')).digest('hex').slice(0, 10);
}
const make = (name, message, stack) => ({ name, message, stack: `${name}: ${message}\n${stack}` });
const stackA = (release, col) => `    at cart.total (https://shop.example/assets/cart.${release === '1.4.0' ? '7be201' : 'c91d04'}.js:1:${col})\n    at render (https://shop.example/assets/app.4f1c9a.js:1:882)`;   // the file hash and the column change with each release
const events = [];
for (let i = 0; i < 400; i += 1) { const release = i < 250 ? '1.4.0' : '1.4.1'; events.push({ release, err: make('TypeError', `Cannot read properties of undefined (reading 'price') for item ${1000 + i}`, stackA(release, 10 + (i % 7) + (release === '1.4.1' ? 30 : 0))) }); }
for (let i = 0; i < 300; i += 1) events.push({ release: '1.4.1', err: make('NetworkError', `Failed to fetch /api/orders/${crypto.randomBytes(6).toString('hex')}`, '    at fetchOrders (https://shop.example/assets/api.9ab3c2.js:1:40)') });
for (let i = 0; i < 12; i += 1) events.push({ release: '1.4.1', err: make('Error', 'Script error.', '    at chrome-extension://abc/inject.js:1:1') });
const issues = new Map();
for (const e of events) {
  const id = fingerprint(e.err); const g = issues.get(id) || { title: `${e.err.name}: ${e.err.message.slice(0, 50)}`, count: 0, byRelease: {} };
  g.count += 1; g.byRelease[e.release] = (g.byRelease[e.release] || 0) + 1; issues.set(id, g);
}
console.log(`${events.length} raw events -> ${issues.size} issues`);
for (const [id, g] of [...issues].sort((a, b) => b[1].count - a[1].count)) console.log(`  ${id}  ${String(g.count).padStart(3)}  ${JSON.stringify(g.byRelease)}  ${g.title}`);

// 2. BREADCRUMBS: a small ring buffer of what happened just before the error. Attach it to the report, scrubbed of personal data.
class Breadcrumbs {
  constructor(max = 5) { this.max = max; this.items = []; }
  add(type, data) { this.items.push({ t: Date.now() % 100000, type, data }); if (this.items.length > this.max) this.items.shift(); }   // oldest falls off
  snapshot() { return this.items.map((b) => ({ ...b, data: String(b.data).replace(/[\w.+-]+@[\w-]+\.\w+/g, '[email]') })); }
}
const crumbs = new Breadcrumbs(5);
['click #add-to-cart', 'GET /api/cart 200', 'route /checkout', 'input email=asha@example.com', 'POST /api/pay 502', 'click #retry'].forEach((c, i) => crumbs.add(['ui', 'http', 'nav', 'ui', 'http', 'ui'][i], c));
console.log('\nbreadcrumbs kept with the error (last 5 of 6, email scrubbed):');
crumbs.snapshot().forEach((b) => console.log('  ', b.type.padEnd(4), b.data));
