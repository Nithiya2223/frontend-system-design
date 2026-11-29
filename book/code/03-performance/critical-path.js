// critical-path.js: how render-blocking CSS and scripts delay the first paint, and how to fix it.
// Run: node critical-path.js      (needs Playwright, see lib.js). The delays are simulated, the effect is real.
const { serve, delayed, repeat, median, round, table, paintTime } = require('./lib');

const CSS = 'body{font:18px sans-serif;margin:2rem}h1{font-size:2rem}' + '/*' + 'x'.repeat(20000) + '*/';   // a "big" stylesheet
const CRITICAL = 'body{font:18px sans-serif;margin:2rem}h1{font-size:2rem}';                            // only what the first screen needs
const BODY = '<h1>Welcome</h1><p>This text is what the user came for.</p>';

const pages = {
  // A: the unoptimized page. CSS (400 ms) blocks rendering, the sync script (700 ms) blocks the HTML parser.
  '/a': `<!doctype html><head><link rel="stylesheet" href="/app.css"><script src="/app.js"></script></head><body>${BODY}</body>`,
  // B: script deferred, so the parser never waits for it. The CSS still blocks painting.
  '/b': `<!doctype html><head><link rel="stylesheet" href="/app.css"><script src="/app.js" defer></script></head><body>${BODY}</body>`,
  // C: critical CSS inlined, the full stylesheet loads without blocking, script deferred.
  '/c': `<!doctype html><head><style>${CRITICAL}</style>
<link rel="stylesheet" href="/app.css" media="print" onload="this.media='all'">
<script src="/app.js" defer></script></head><body>${BODY}</body>`,
};

function handler(req, res) {
  const path = req.url.split('?')[0];
  if (pages[path]) { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(pages[path]); }
  if (path === '/app.css') return delayed(400, () => { res.writeHead(200, { 'Content-Type': 'text/css' }); res.end(CSS); });
  if (path === '/app.js') return delayed(700, () => { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end('window.__ran = true;'); });
  res.writeHead(404); res.end();
}

(async () => {
  const srv = await serve(handler);
  const rows = [['variant', 'first contentful paint (ms)', 'what changed']];
  const names = { '/a': 'A  blocking CSS + sync script', '/b': 'B  script deferred', '/c': 'C  critical CSS inlined, rest async' };
  for (const path of ['/a', '/b', '/c']) {
    const runs = await repeat(3, async (page) => {
      await page.goto(srv.url + path, { waitUntil: 'load' });
      return paintTime(page);
    });
    rows.push([names[path], round(median(runs)), path === '/a' ? 'baseline' : path === '/b' ? 'parser no longer waits for the script' : 'nothing blocks the first paint']);
  }
  table(rows);
  srv.close();
})();
