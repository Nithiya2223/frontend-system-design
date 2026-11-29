// mini-cdn.js: a 60-line SHARED cache (a CDN edge) that obeys Cache-Control, Vary, ETag and stale-while-revalidate.
// Run: node mini-cdn.js (Node only). It sits between the client and an origin server and tags each answer with X-Cache.
const http = require('http');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const listen = (srv) => new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv.address().port)));

// ---- the origin: counts how often it is really asked ------------------------------------------------------------------
let originHits = 0, version = 1;
const origin = http.createServer((req, res) => {
  originHits += 1;
  const send = (code, headers, body) => { res.writeHead(code, headers); res.end(body); };
  if (req.url === '/app.4f1c.js') return send(200, { 'Cache-Control': 'public, max-age=31536000, immutable' }, 'code');
  if (req.url === '/api/me') return send(200, { 'Cache-Control': 'private, no-store' }, 'Asha, your private data');
  if (req.url === '/api/products') {
    const etag = `"v${version}"`;
    if (req.headers['if-none-match'] === etag) return send(304, { ETag: etag, 'Cache-Control': 'public, s-maxage=1, stale-while-revalidate=5' });
    return send(200, { ETag: etag, 'Cache-Control': 'public, s-maxage=1, stale-while-revalidate=5' }, `products v${version}`);
  }
  if (req.url === '/api/hello') {                                             // same URL, different answer per language
    const lang = req.headers['accept-language'] || 'en';
    return send(200, { Vary: 'Accept-Language', 'Cache-Control': 'public, max-age=60' }, lang === 'ta' ? 'vanakkam' : 'hello');
  }
  send(404, {}, 'no');
});

// ---- the shared cache --------------------------------------------------------------------------------------------------
const store = new Map();                                                      // url -> [{ varyKey, status, headers, body, at, ttl, swr }]
const directive = (cc, name) => { const m = new RegExp(`(?:^|,\\s*)${name}(?:=(\\d+))?`).exec(cc || ''); return m ? (m[1] === undefined ? true : Number(m[1])) : null; };
const get = (port, url, headers = {}) => new Promise((resolve) => http.get({ port, path: url, host: '127.0.0.1', headers }, (r) => {
  let b = ''; r.on('data', (c) => { b += c; }); r.on('end', () => resolve({ status: r.statusCode, headers: r.headers, body: b })); }));

async function fetchAndStore(oport, url, reqHeaders, old) {
  const up = await get(oport, url, old && old.headers.etag ? { ...reqHeaders, 'If-None-Match': old.headers.etag } : reqHeaders);
  if (up.status === 304 && old) { old.at = Date.now(); return { entry: old, how: 'REVALIDATED (304)' }; }
  const cc = up.headers['cache-control'] || '';
  if (directive(cc, 'private') || directive(cc, 'no-store')) return { entry: up, how: 'BYPASS (private)' };
  const ttl = directive(cc, 's-maxage') ?? directive(cc, 'max-age') ?? 0;
  const vary = (up.headers.vary || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
  const e = { ...up, at: Date.now(), ttl: ttl * 1000, swr: (directive(cc, 'stale-while-revalidate') || 0) * 1000, vary };
  e.varyKey = vary.map((h) => reqHeaders[h] || '').join('|');
  store.set(url, [...(store.get(url) || []).filter((x) => x.varyKey !== e.varyKey), e]);
  return { entry: e, how: 'MISS' };
}
function edge(oport) {
  return http.createServer(async (req, res) => {
    const list = store.get(req.url) || [];
    const hit = list.find((e) => e.vary.map((h) => req.headers[h] || '').join('|') === e.varyKey);
    let how, entry;
    if (!hit) ({ entry, how } = await fetchAndStore(oport, req.url, req.headers, null));
    else { const age = Date.now() - hit.at;
      if (age < hit.ttl) { entry = hit; how = 'HIT'; }
      else if (age < hit.ttl + hit.swr) { entry = hit; how = 'STALE (refreshing behind)'; fetchAndStore(oport, req.url, req.headers, hit); }
      else ({ entry, how } = await fetchAndStore(oport, req.url, req.headers, hit)); }
    res.writeHead(entry.status === 304 ? 200 : entry.status, { 'X-Cache': how }); res.end(entry.body);
  });
}

(async () => {
  const oport = await listen(origin); const eport = await listen(edge(oport));
  const rows = [['request', 'X-Cache', 'body', 'origin requests so far']];
  const ask = async (label, url, h) => { const r = await get(eport, url, h); rows.push([label, r.headers['x-cache'], r.body, originHits]); };
  await ask('app.4f1c.js', '/app.4f1c.js'); await ask('app.4f1c.js again', '/app.4f1c.js');
  await ask('/api/me', '/api/me'); await ask('/api/me again', '/api/me');
  await ask('/api/products', '/api/products'); await ask('/api/products again (fresh)', '/api/products');
  await sleep(1200);                                                         // s-maxage=1 has passed: stale, but inside the swr window
  version = 2;                                                                // the data changes at the origin
  await ask('/api/products (stale)', '/api/products'); await sleep(100);
  await ask('/api/products (refreshed)', '/api/products');
  await ask('/api/hello, English', '/api/hello', { 'Accept-Language': 'en' });
  await ask('/api/hello, Tamil', '/api/hello', { 'Accept-Language': 'ta' });
  await ask('/api/hello, English again', '/api/hello', { 'Accept-Language': 'en' });
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  rows.forEach((r) => console.log(r.map((x, i) => String(x).padEnd(w[i])).join('  ').trimEnd()));
  process.exit(0);
})();
