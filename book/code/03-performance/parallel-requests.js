// parallel-requests.js: independent requests started one after another vs all at once. Run: node parallel-requests.js (Node only)
// Each call takes 120 ms on the server. The page needs three independent pieces of data: the user, their orders and recommendations.
const http = require('http');

const server = http.createServer((req, res) => setTimeout(() => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ path: req.url })); }, 120));

server.listen(0, '127.0.0.1', async () => {
  const get = (path) => fetch(`http://127.0.0.1:${server.address().port}${path}`).then((r) => r.json());
  const time = async (fn) => { const t = Date.now(); await fn(); return Date.now() - t; };

  // Unoptimized: a request WATERFALL. Each await waits for the previous call, although none of them needs the other's result.
  const sequential = await time(async () => { await get('/user'); await get('/orders'); await get('/recommendations'); });

  // Optimized: start all three at once and wait for them together. Total time is the slowest call, not the sum.
  const parallel = await time(async () => { await Promise.all([get('/user'), get('/orders'), get('/recommendations')]); });

  // Genuinely dependent calls (the second needs the first's result) cannot be parallel. Remove the dependency instead:
  // let the server return both in one response (a BFF or GraphQL, see Chapter 1) or start the second call as early as possible.
  console.log(`3 calls x 120 ms of server time`);
  console.log(`  one after another : ${sequential} ms   (about the sum)`);
  console.log(`  Promise.all       : ${parallel} ms   (about the slowest one, ${(sequential / parallel).toFixed(1)}x faster)`);
  server.close();
});
