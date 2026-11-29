// script-loading.js: sync vs async vs defer for a slow third-party script. Run: node script-loading.js (needs Playwright)
const { serve, delayed, repeat, median, round, table, paintTime } = require('./lib');

const page = (attr) => `<!doctype html><head><meta charset="utf-8"><script src="/third-party.js" ${attr}></script></head>
<body><h1>Article</h1><p>Lots of content here.</p>
<script>window.__parsedAt = performance.now();</script></body>`;      // runs when the parser reaches the end of the body

function handler(req, res) {
  const path = req.url.split('?')[0];
  const m = /^\/(sync|async|defer)$/.exec(path);
  if (m) { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(page(m[1] === 'sync' ? '' : m[1])); }
  if (path === '/third-party.js') return delayed(800, () => { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end('window.__ranAt = performance.now();'); });
  res.writeHead(404); res.end();
}

(async () => {
  const srv = await serve(handler);
  const rows = [['script tag', 'first paint', 'HTML fully parsed', 'DOMContentLoaded', 'script ran', 'order guaranteed']];
  for (const v of ['sync', 'async', 'defer']) {
    const runs = await repeat(3, async (p) => {
      await p.goto(`${srv.url}/${v}`, { waitUntil: 'load' });
      const fcp = await paintTime(p);
      return p.evaluate((fcp) => ({
        fcp,
        parsed: window.__parsedAt,
        dcl: performance.getEntriesByType('navigation')[0].domContentLoadedEventStart,
        ran: window.__ranAt,
      }), fcp);
    });
    const m = (k) => round(median(runs.map((r) => r[k])));
    rows.push([v === 'sync' ? '<script src>' : `<script ${v}>`, m('fcp'), m('parsed'), m('dcl'), m('ran'), v === 'async' ? 'no' : 'yes']);
  }
  table(rows);
  console.log('\nAll times in ms. sync blocks the parser. async does not, but runs whenever it arrives. defer waits for the HTML,');
  console.log('keeps order, and runs before DOMContentLoaded (so DOMContentLoaded waits for it, async does not).');
  srv.close();
})();
