// text-waterfall.js: print a request waterfall as text, from Resource Timing. Run: node text-waterfall.js [url] (needs Playwright)
// Without a url it loads a built-in demo page that has a typical dependency chain: HTML -> CSS -> font and image.
const { serve, delayed, launch, round } = require('./lib');

const demo = (req, res) => {
  const p = req.url.split('?')[0];
  const send = (ms, type, body) => delayed(ms, () => { res.writeHead(200, { 'Content-Type': type }); res.end(body); });
  if (p === '/') return send(120, 'text/html', `<!doctype html><link rel="stylesheet" href="/style.css"><script src="/app.js" defer></script><h1>Shop</h1><img src="/product.svg" width="300" height="200">`);
  if (p === '/style.css') return send(150, 'text/css', `@font-face{font-family:F;src:url(/font.woff2)}body{font-family:F,sans-serif;background:url(/bg.svg)}`);
  if (p === '/app.js') return send(250, 'text/javascript', `fetch('/api/items').then(r=>r.json())`);
  if (p === '/api/items') return send(300, 'application/json', '[1,2,3]');
  if (p === '/font.woff2') return send(200, 'font/woff2', 'x'.repeat(2000));
  if (p === '/product.svg' || p === '/bg.svg') return send(350, 'image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#999"/></svg>');
  res.writeHead(404); res.end();
};

(async () => {
  const srv = process.argv[2] ? null : await serve(demo);
  const url = process.argv[2] || srv.url + '/';
  const browser = await launch();
  const page = await (await browser.newContext()).newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  const rows = await page.evaluate(() => [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')].map((e) => ({
    name: new URL(e.name).pathname || '/', type: e.initiatorType || 'document', start: e.startTime, wait: e.responseStart - e.requestStart, load: e.responseEnd - e.responseStart, end: e.responseEnd })));
  const scale = 25;                                                  // one character = 25 ms
  console.log(`${'request'.padEnd(14)}${'initiator'.padEnd(11)}${'start'.padStart(6)}${'wait'.padStart(6)}${'load'.padStart(6)}  timeline (. = waiting for the server, # = downloading, 1 char = ${scale} ms)`);
  for (const r of rows) {
    const pad = ' '.repeat(Math.round(r.start / scale));
    const bar = '.'.repeat(Math.max(1, Math.round(r.wait / scale))) + '#'.repeat(Math.max(1, Math.round(r.load / scale)));
    console.log(`${r.name.padEnd(14)}${r.type.padEnd(11)}${round(r.start).padStart(6)}${round(r.wait).padStart(6)}${round(r.load).padStart(6)}  ${pad}${bar}`);
  }
  console.log(`\ntotal: ${round(Math.max(...rows.map((r) => r.end)))} ms. Each row that starts where another ends depends on it (the chain to shorten).`);
  await browser.close(); srv?.close();
})();
