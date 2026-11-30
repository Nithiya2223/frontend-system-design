// trace-fetch.js: one trace id from the button click to the database. Run: node trace-fetch.js (Node only)
// The browser creates a W3C "traceparent" header: version-traceid-spanid-flags. Each service keeps the trace id, makes a NEW span
// id for its own work, and logs both. Joining the logs by trace id rebuilds the path of one request.
const http = require('http'), crypto = require('crypto');
const hex = (n) => crypto.randomBytes(n).toString('hex');
const spans = [];                                                                     // a collector. In production: OpenTelemetry exporters
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const parse = (h) => { const [, traceId, parentId] = (h || '').split('-'); return { traceId: traceId || hex(16), parentId }; };

function service(name, work) {
  return http.createServer(async (req, res) => {
    const { traceId, parentId } = parse(req.headers.traceparent), spanId = hex(8), start = Date.now();
    try { await work({ traceId, spanId }); res.writeHead(200); res.end('ok'); }
    finally { spans.push({ traceId, spanId, parentId, name, ms: Date.now() - start }); }
  });
}
const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(s.address().port)));
const call = (port, ctx) => fetch(`http://127.0.0.1:${port}/`, { headers: { traceparent: `00-${ctx.traceId}-${ctx.spanId}-01` } });

(async () => {
  const db = service('orders-db query', async () => sleep(180));                                   // the slow part
  const dbPort = await listen(db);
  const api = service('orders-api', async (ctx) => { await sleep(10); await call(dbPort, ctx); await sleep(5); });
  const apiPort = await listen(api);
  const gateway = service('api-gateway', async (ctx) => { await sleep(5); await call(apiPort, ctx); });
  const gwPort = await listen(gateway);

  // THE BROWSER SIDE: a fetch wrapper that starts the trace and tags the user-visible span.
  async function tracedFetch(label) {
    const ctx = { traceId: hex(16), spanId: hex(8) }, start = Date.now();
    const res = await call(gwPort, ctx);
    spans.push({ traceId: ctx.traceId, spanId: ctx.spanId, parentId: undefined, name: `browser: ${label}`, ms: Date.now() - start });
    return { res, traceId: ctx.traceId };
  }
  const { traceId } = await tracedFetch('click Place order');
  await new Promise((r) => setTimeout(r, 50));
  const mine = spans.filter((s) => s.traceId === traceId);
  const print = (parent, depth) => mine.filter((s) => s.parentId === parent).forEach((s) => { console.log(`${'  '.repeat(depth)}${s.name.padEnd(28 - depth * 2)} ${String(s.ms).padStart(4)} ms  ${'#'.repeat(Math.round(s.ms / 10))}`); print(s.spanId, depth + 1); });
  console.log('trace', traceId); print(undefined, 0);
  console.log('\nThe browser span covers everything the user waited for. The widest child span is where to look: the database query.');
  [db, api, gateway].forEach((s) => s.close());
})();
