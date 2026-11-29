// layout-thrashing.js: mixing DOM reads and writes forces a layout on every loop turn.
// Run: node layout-thrashing.js (needs Playwright)
const { serve, launch, median, round, table } = require('./lib');

const page = `<!doctype html><meta charset="utf-8">
<style>.row{width:200px;padding:4px;font:14px sans-serif}</style>
<div id="list"></div>
<script>
  const N = 3000, rows = [];
  for (let i = 0; i < N; i += 1) {
    const d = document.createElement('div');
    d.className = 'row'; d.textContent = 'Row ' + i;
    document.getElementById('list').append(d); rows.push(d);
  }
  const half = () => rows[0].parentNode.offsetWidth / 2;

  // Slow: read, write, read, write. Each read must flush the pending style change,
  // so the browser lays out the whole page N times. This is "layout thrashing".
  window.thrash = () => {
    const t = performance.now();
    for (const r of rows) { const w = r.parentNode.offsetWidth; r.style.width = (w / 2) + 'px'; }
    return performance.now() - t;
  };
  // Fixed: do ALL reads first, then ALL writes. The browser lays out once.
  window.batched = () => {
    const t = performance.now(), w = half();
    for (const r of rows) r.style.width = w + 'px';
    document.body.offsetWidth;                       // force the one layout, for a fair timing
    return performance.now() - t;
  };
  // Also fixed: run the writes in the next frame, right before the browser renders.
  window.inFrame = () => new Promise((done) => requestAnimationFrame(() => {
    const t = performance.now(), w = half();
    for (const r of rows) r.style.width = w + 'px';
    document.body.offsetWidth;
    done(performance.now() - t);
  }));
</script>`;

(async () => {
  const srv = await serve((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(page);
  });
  const browser = await launch();
  const p = await (await browser.newContext()).newPage();
  await p.goto(srv.url);
  const run = async (name) => {
    const xs = [];
    for (let i = 0; i < 5; i += 1) {
      await p.evaluate(() => document.querySelectorAll('.row').forEach((r) => { r.style.width = ''; }));
      xs.push(await p.evaluate((n) => window[n](), name));
    }
    return median(xs);
  };
  const t = await run('thrash'), b = await run('batched'), f = await run('inFrame');
  table([
    ['version', 'time for 3000 rows (ms)', 'vs thrashing'],
    ['reads and writes interleaved', round(t), '1x'],
    ['reads first, then writes', round(b, 1), `${round(t / b)}x faster`],
    ['same, inside requestAnimationFrame', round(f, 1), `${round(t / f)}x faster`],
  ]);
  await browser.close(); srv.close();
})();
