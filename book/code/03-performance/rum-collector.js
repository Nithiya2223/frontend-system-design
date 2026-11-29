// rum-collector.js: a tiny real-user-monitoring back end. Run: node rum-collector.js (Node only)
// Browsers send one small JSON beacon per metric (see web-vitals-client.js). The server stores them and reports the 75th
// percentile per metric and device, which is what Core Web Vitals assessment and CrUX use. Here the beacons are simulated.
const http = require('http');

const THRESHOLDS = { LCP: [2500, 4000], INP: [200, 500], CLS: [0.1, 0.25], TTFB: [800, 1800] };   // [good up to, poor above]
const rating = (name, v) => (v <= THRESHOLDS[name][0] ? 'good' : v <= THRESHOLDS[name][1] ? 'needs improvement' : 'poor');
const p75 = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.ceil(0.75 * s.length) - 1]; };

const store = [];                                                          // use a database or a metrics service in production
const server = http.createServer((req, res) => {
  if (req.method !== 'POST' || req.url !== '/rum') { res.writeHead(404); return res.end(); }
  let body = ''; req.on('data', (c) => { body += c; if (body.length > 4096) req.destroy(); });                // cap the size: this endpoint is public
  req.on('end', () => {
    try {
      const b = JSON.parse(body);
      if (THRESHOLDS[b.name] && Number.isFinite(b.value) && typeof b.device === 'string' && typeof b.page === 'string') store.push({ name: b.name, value: b.value, device: b.device.slice(0, 10), page: b.page.slice(0, 100) });
    } catch { /* ignore malformed beacons */ }
    res.writeHead(204); res.end();                                         // beacons do not need a response body
  });
});

server.listen(0, '127.0.0.1', async () => {
  const url = `http://127.0.0.1:${server.address().port}/rum`;
  // Simulate 400 visits: mobile users are slower and have worse INP than desktop users.
  let seed = 3; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const sample = (median, spread) => median * Math.exp((rnd() - 0.5) * spread);
  const sends = [];
  for (let i = 0; i < 400; i += 1) {
    const mobile = rnd() < 0.65, device = mobile ? 'mobile' : 'desktop';
    const m = { LCP: sample(mobile ? 2600 : 1500, 1.2), INP: sample(mobile ? 230 : 90, 1.3), CLS: sample(mobile ? 0.07 : 0.03, 1.8), TTFB: sample(mobile ? 700 : 300, 1.1) };
    for (const [name, value] of Object.entries(m)) sends.push(fetch(url, { method: 'POST', body: JSON.stringify({ name, value, device, page: '/product' }) }));
  }
  await Promise.all(sends);
  console.log(`${store.length} beacons received`);
  for (const device of ['mobile', 'desktop']) {
    console.log(`\n/product on ${device}`);
    for (const name of Object.keys(THRESHOLDS)) {
      const v = p75(store.filter((s) => s.device === device && s.name === name).map((s) => s.value));
      console.log(`  ${name.padEnd(5)} p75 ${String(name === 'CLS' ? v.toFixed(3) : Math.round(v)).padStart(6)}   ${rating(name, v)}`);
    }
  }
  console.log('\nAssess mobile and desktop separately: a good desktop number hides a poor mobile one. Never average percentiles of different groups.');
  server.close();
});
