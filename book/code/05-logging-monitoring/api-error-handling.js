// api-error-handling.js: classify every way a request can fail, decide whether to retry, and report only what matters.
// Run: node api-error-handling.js (Node only; fetch is the same API as in the browser)
const http = require('http');
let flaky = 0;
const server = http.createServer((req, res) => {
  const send = (code, body, h = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', 'X-Request-Id': 'req-' + code, ...h }); res.end(body); };
  if (req.url === '/ok') return send(200, '{"ok":true}');
  if (req.url === '/missing') return send(404, '{"error":"not found"}');
  if (req.url === '/limited') return send(429, '{}', { 'Retry-After': '1' });
  if (req.url === '/boom') return send(500, '{"error":"db down"}');
  if (req.url === '/flaky') return flaky++ < 2 ? send(503, '{}') : send(200, '{"ok":true}');
  if (req.url === '/badjson') return send(200, '<html>oops</html>');
  if (req.url === '/slow') return setTimeout(() => send(200, '{}'), 400);
  if (req.url === '/drop') return req.socket.destroy();
});
const reports = [];                                                                   // what would go to the error tracker
function classify(err, res) {
  if (err instanceof SyntaxError) return 'bad-response';                              // a 200 whose body is not JSON: check this BEFORE the status
  if (res) return res.status >= 500 ? 'server' : res.status === 429 ? 'rate-limited' : 'client';
  if (err.name === 'TimeoutError' || err.name === 'AbortError') return 'timeout';
  return 'network';                                                                   // fetch rejects with TypeError when no response arrived
}
async function request(url, { method = 'GET', retries = 2, timeoutMs = 200 } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    let res, err;
    try { res = await fetch(url, { method, signal: AbortSignal.timeout(timeoutMs) }); if (res.ok) { await res.clone().json(); return { ok: true, attempts: attempt + 1 }; } }
    catch (e) { err = e; }
    const kind = classify(err, res);
    const retryable = ['server', 'timeout', 'network', 'rate-limited'].includes(kind) && (method === 'GET' || method === 'HEAD');   // never blindly retry a POST
    if (retryable && attempt < retries) { await new Promise((r) => setTimeout(r, kind === 'rate-limited' ? 50 : 20 * 2 ** attempt)); continue; }   // backoff (shortened here)
    // report: client errors such as 404 and 401 are normal flow. Everything else is a signal, once, with the request id.
    if (kind !== 'client') reports.push({ url: url.replace(/^.*:\d+/, ''), kind, status: res?.status, requestId: res?.headers.get('x-request-id'), attempts: attempt + 1 });
    return { ok: false, kind, attempts: attempt + 1 };
  }
}
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const rows = [];
  for (const [label, path, opts] of [['success', '/ok'], ['404 not found', '/missing'], ['429 rate limited', '/limited'], ['500 server error', '/boom'], ['503 twice, then ok', '/flaky'],
    ['200 but HTML, not JSON', '/badjson'], ['too slow (timeout)', '/slow'], ['connection dropped', '/drop'], ['POST that fails', '/boom', { method: 'POST' }]]) {
    const r = await request(base + path, opts); rows.push([label.padEnd(24), r.ok ? 'ok' : r.kind, `attempts ${r.attempts}`]);
  }
  console.log(['scenario'.padEnd(24), 'result'.padEnd(12), 'tries'].join('  ')); rows.forEach((r) => console.log(r.map((c, i) => (i === 1 ? c.padEnd(12) : c)).join('  ')));
  console.log(`\n${reports.length} reports sent (404 is expected behaviour and is not reported):`); reports.forEach((r) => console.log('  ', JSON.stringify(r)));
  server.close();
});
