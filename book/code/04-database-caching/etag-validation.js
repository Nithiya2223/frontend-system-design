// etag-validation.js: conditional requests. A 304 sends no body: the client reuses its copy. Run: node etag-validation.js
const http = require('http'), crypto = require('crypto');
const body = 'x'.repeat(50000), etag = `"${crypto.createHash('sha1').update(body).digest('hex').slice(0, 12)}"`;
const modified = new Date(Date.now() - 3 * 86400000).toUTCString();          // last changed three days ago

const srv = http.createServer((req, res) => {
  const inm = req.headers['if-none-match'], ims = req.headers['if-modified-since'];
  const notChanged = inm ? inm === etag : ims ? new Date(ims) >= new Date(modified) : false;     // ETag has priority over the date
  const h = { ETag: etag, 'Last-Modified': modified, 'Cache-Control': 'no-cache' };              // no-cache = store it, but ALWAYS validate
  if (notChanged) { res.writeHead(304, h); return res.end(); }
  res.writeHead(200, h); res.end(body);
});
srv.listen(0, '127.0.0.1', async () => {
  const url = `http://127.0.0.1:${srv.address().port}/data`;
  const call = async (label, headers) => { const r = await fetch(url, { headers, cache: 'no-store' }); const b = (await r.text()).length;
    console.log(`${label.padEnd(34)} ${r.status}  body ${String(b).padStart(5)} bytes`); return r; };
  const first = await call('first request', {});
  await call('If-None-Match: <etag>', { 'If-None-Match': first.headers.get('etag') });
  await call('If-Modified-Since: <date>', { 'If-Modified-Since': first.headers.get('last-modified') });
  await call('If-None-Match: "old-version"', { 'If-None-Match': '"old-version"' });
  // Heuristic freshness: with Last-Modified and NO Cache-Control, a cache may reuse the copy for ~10% of its age (RFC 9111).
  const ageDays = 3, heuristic = ageDays * 0.1 * 24;
  console.log(`\nno Cache-Control, changed ${ageDays} days ago -> a browser may reuse it without asking for about ${heuristic.toFixed(1)} hours`);
  srv.close();
});
