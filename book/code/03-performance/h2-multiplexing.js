// h2-multiplexing.js: 24 requests over HTTP/1.1 (6 connections, like a browser) vs HTTP/2 (1 connection, many streams).
// Run: node h2-multiplexing.js     (Node only). It uses HTTP/2 over plain TCP ("h2c") so no certificate is needed. Browsers
// only speak HTTP/2 over TLS, but the multiplexing is the same. Each response takes 100 ms on the server.
const http = require('http');
const http2 = require('http2');

const REQUESTS = 24, SERVER_MS = 100;
const handler = (req, res) => setTimeout(() => { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); }, SERVER_MS);

function listen(server) { return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server.address().port))); }

(async () => {
  let h1Connections = 0, h2Connections = 0;
  const s1 = http.createServer(handler); s1.on('connection', () => { h1Connections += 1; });
  const s2 = http2.createServer(handler); s2.on('session', () => { h2Connections += 1; });
  const [p1, p2] = [await listen(s1), await listen(s2)];

  // HTTP/1.1: a browser opens up to 6 connections per host, and each carries one request at a time.
  const agent = new http.Agent({ keepAlive: true, maxSockets: 6 });
  let t = Date.now();
  await Promise.all(Array.from({ length: REQUESTS }, () => new Promise((ok) => http.get({ host: '127.0.0.1', port: p1, agent, path: '/' }, (r) => { r.resume(); r.on('end', ok); }))));
  const h1 = Date.now() - t;

  // HTTP/2: one connection, every request is a stream on it, and they all run at the same time.
  const client = http2.connect(`http://127.0.0.1:${p2}`);
  t = Date.now();
  await Promise.all(Array.from({ length: REQUESTS }, () => new Promise((ok) => { const r = client.request({ ':path': '/' }); r.resume(); r.on('end', ok); r.end(); })));
  const h2 = Date.now() - t;

  console.log(`${REQUESTS} requests, ${SERVER_MS} ms of server time each`);
  console.log(`HTTP/1.1  6 sockets   ${String(h1).padStart(4)} ms   connections used: ${h1Connections}   (4 waves of 6 requests)`);
  console.log(`HTTP/2    1 session   ${String(h2).padStart(4)} ms   connections used: ${h2Connections}   (all 24 streams at once)`);
  console.log('\nHTTP/2 removes the 6-connection queue. HTTP/3 also removes the shared TCP loss recovery: one lost packet no longer stalls every stream.');
  client.close(); agent.destroy(); s1.close(); s2.close(); s1.closeAllConnections?.();
})();
