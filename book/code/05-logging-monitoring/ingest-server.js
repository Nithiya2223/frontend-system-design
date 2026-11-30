// ingest-server.js: the backend half of client logging, at a high level: validate, limit, deduplicate, enrich, queue, aggregate.
// Run: node ingest-server.js (Node only). In production the queue is Kafka, SQS or similar, and storage is a log or metrics database.
const http = require('http'), crypto = require('crypto');
const LEVELS = new Set(['debug', 'info', 'warn', 'error']);
const MAX_BODY = 64 * 1024, MAX_EVENTS = 100, RATE = { capacity: 5, refillPerSec: 1 };            // per client: a burst of 5 batches, then 1 per second

function validateEvent(e) {                                                                      // never trust the client: check shape, type and size
  if (typeof e !== 'object' || e === null) return 'not an object';
  if (typeof e.id !== 'string' || e.id.length > 64) return 'bad id';
  if (!LEVELS.has(e.level)) return 'bad level';
  if (typeof e.message !== 'string' || e.message.length > 1000) return 'bad message';
  if (!Number.isFinite(e.t)) return 'bad timestamp';
  return null;
}
const stats = { requests: 0, accepted: 0, duplicates: 0, invalid: 0, tooLarge: 0, limited: 0 };
const seen = new Set(), queue = [], buckets = new Map();
function takeToken(client, now) {                                                                // a token bucket: fair and cheap
  const b = buckets.get(client) || { tokens: RATE.capacity, at: now };
  b.tokens = Math.min(RATE.capacity, b.tokens + ((now - b.at) / 1000) * RATE.refillPerSec); b.at = now;
  const ok = b.tokens >= 1; if (ok) b.tokens -= 1; buckets.set(client, b); return ok;
}
const server = http.createServer((req, res) => {
  stats.requests += 1; const chunks = []; let size = 0;
  req.on('data', (c) => { size += c.length; if (size <= MAX_BODY) chunks.push(c); });
  req.on('end', () => {
    if (size > MAX_BODY) { stats.tooLarge += 1; res.writeHead(413); return res.end(); }
    if (!takeToken(req.headers['x-client'] || req.socket.remoteAddress, Date.now())) { stats.limited += 1; res.writeHead(429, { 'Retry-After': '1' }); return res.end(); }
    let body; try { body = JSON.parse(Buffer.concat(chunks).toString()); } catch { stats.invalid += 1; res.writeHead(400); return res.end(); }
    if (!Array.isArray(body.events) || body.events.length > MAX_EVENTS) { stats.invalid += 1; res.writeHead(400); return res.end(); }
    for (const e of body.events) {
      if (validateEvent(e)) { stats.invalid += 1; continue; }
      if (seen.has(e.id)) { stats.duplicates += 1; continue; }                                     // a retried batch: ignore the repeat
      seen.add(e.id); stats.accepted += 1;
      queue.push({ ...e, ...body.context, receivedAt: Date.now() });                               // enrich on the SERVER: it owns the clock
    }
    res.writeHead(204); res.end();                                                                 // answer fast, do the heavy work off the request path
  });
});
const post = (port, body, client = 'a') => fetch(`http://127.0.0.1:${port}/ingest`, { method: 'POST', headers: { 'X-Client': client }, body: typeof body === 'string' ? body : JSON.stringify(body) }).then((r) => r.status);
server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port, id = () => crypto.randomUUID();
  const ev = (level, message) => ({ id: id(), level, message, t: Date.now() });
  const ctx = (release, route) => ({ context: { release, route } });
  const dup = ev('error', 'TypeError: price'); const codes = [];
  codes.push(await post(port, { ...ctx('1.4.0', '/cart'), events: [ev('info', 'view'), dup, ev('error', 'TypeError: price')] }, 'c1'));
  codes.push(await post(port, { ...ctx('1.4.0', '/cart'), events: [dup] }, 'c1'));                  // the retry of an event already stored
  codes.push(await post(port, { ...ctx('1.4.1', '/checkout'), events: [ev('error', 'Failed to fetch'), { id: 1, level: 'shout', message: 5 }] }, 'c2'));
  codes.push(await post(port, 'not json', 'c3'));
  codes.push(await post(port, { events: [{ ...ev('info', 'x'), pad: 'y'.repeat(70000) }] }, 'c4'));
  for (let i = 0; i < 8; i += 1) codes.push(await post(port, { ...ctx('1.4.1', '/checkout'), events: [ev('info', 'flood')] }, 'noisy'));   // one client floods
  console.log('HTTP status codes returned :', codes.join(' '));
  console.log('server counters            :', JSON.stringify(stats));
  // the AGGREGATOR: turns the queue into the numbers a dashboard shows
  const agg = {}; for (const e of queue) { const k = `${e.release} ${e.route}`; const a = (agg[k] ||= { events: 0, errors: 0 }); a.events += 1; if (e.level === 'error') a.errors += 1; }
  console.log('\ndashboard rows (release route : events, errors, error share):');
  for (const [k, a] of Object.entries(agg)) console.log(`  ${k.padEnd(18)} ${String(a.events).padStart(3)} ${String(a.errors).padStart(3)}   ${(a.errors / a.events * 100).toFixed(0)}%`);
  server.close();
});
