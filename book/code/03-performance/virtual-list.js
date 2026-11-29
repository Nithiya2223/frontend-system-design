// virtual-list.js: render 20,000 rows by creating all of them, or only the ones in view ("windowing"). Run: node virtual-list.js (needs Playwright)
const { serve, launch, median, round, table } = require('./lib');

const page = `<!doctype html><meta charset="utf-8"><style>
  #box{height:400px;overflow:auto;border:1px solid #888;width:320px;position:relative} .row{height:32px;line-height:32px;padding:0 8px;box-sizing:border-box;border-bottom:1px solid #eee;font:14px sans-serif}
</style><div id="box"></div>
<script>
  const N = 20000, ROW = 32, box = document.getElementById('box');
  // Unoptimized: one DOM node per item. Memory, style and layout cost grow with the size of the data.
  // Ongoing cost: change the container width and force layout. With every row in the DOM, layout visits all 20,000.
  window.relayout = () => { const b = document.getElementById('box'); const t = performance.now(); b.style.width = (b.style.width === '300px' ? '320px' : '300px'); b.offsetHeight; return performance.now() - t; };
  window.renderAll = () => { box.innerHTML = ''; box.onscroll = null; const t = performance.now(); const f = document.createDocumentFragment();
    for (let i = 0; i < N; i += 1) { const d = document.createElement('div'); d.className = 'row'; d.textContent = 'Item ' + i; f.append(d); }
    box.append(f); box.offsetHeight; return performance.now() - t; };
  // Optimized: a tall spacer gives the scrollbar its size, and only the rows in view (plus a small buffer) exist.
  window.renderWindow = () => { box.innerHTML = ''; const t = performance.now();
    const spacer = document.createElement('div'); spacer.style.height = N * ROW + 'px'; spacer.style.position = 'relative'; box.append(spacer);
    const draw = () => { const first = Math.max(0, Math.floor(box.scrollTop / ROW) - 5), last = Math.min(N, Math.ceil((box.scrollTop + box.clientHeight) / ROW) + 5);
      spacer.replaceChildren(...Array.from({ length: last - first }, (_, k) => { const d = document.createElement('div'); d.className = 'row'; d.style.cssText = 'position:absolute;left:0;right:0;top:' + (first + k) * ROW + 'px'; d.textContent = 'Item ' + (first + k); return d; })); };
    box.onscroll = () => requestAnimationFrame(draw); draw(); box.offsetHeight; return performance.now() - t; };
</script>`;

(async () => {
  const srv = await serve((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(page); });
  const browser = await launch(); const p = await (await browser.newContext()).newPage(); await p.goto(srv.url);
  const rows = [['version', 'initial render (ms)', 'DOM nodes', 're-layout after a width change (ms)']];
  for (const [label, fn] of [['all 20,000 rows', 'renderAll'], ['windowed (virtualized)', 'renderWindow']]) {
    const times = []; for (let i = 0; i < 3; i += 1) times.push(await p.evaluate((f) => window[f](), fn));
    const nodes = await p.evaluate(() => document.getElementsByTagName('*').length);
    const rl = []; for (let i = 0; i < 7; i += 1) rl.push(await p.evaluate(() => window.relayout()));
    rows.push([label, round(median(times), 1), nodes, round(median(rl), 1)]);
  }
  table(rows);
  console.log('\nVirtualization keeps cost proportional to what is VISIBLE, not to the data size. Libraries: react-window, TanStack Virtual, Angular CDK virtual scroll.');
  console.log('Trade-offs: find-in-page and screen readers see only the rendered rows, rows need a known or measured height, and focus handling needs care.');
  await browser.close(); srv.close();
})();
