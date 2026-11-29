// worker-offload.js: heavy work on the main thread freezes the page; in a Web Worker it does not. Run: node worker-offload.js (needs Playwright)
// We run a 1 second computation and watch a 16 ms "heartbeat" timer. A frozen main thread cannot run the timer on time.
const { serve, launch, round, table } = require('./lib');

const page = `<!doctype html><meta charset="utf-8"><body>
<script>
  const heavy = 'let n = 0; const end = Date.now() + 1000; while (Date.now() < end) { n += Math.sqrt(n + 1); } n;';   // about 1 s of CPU work
  let last = performance.now(), worst = 0, ticks = 0;
  setInterval(() => { const now = performance.now(); worst = Math.max(worst, now - last); last = now; ticks += 1; }, 16);

  window.onMain = async () => { worst = 0; ticks = 0; last = performance.now(); eval(heavy); await new Promise((r) => setTimeout(r, 100)); return { worst, ticks }; };
  window.onWorker = () => new Promise((resolve) => {
    worst = 0; ticks = 0; last = performance.now();
    const w = new Worker(URL.createObjectURL(new Blob(['postMessage(eval(' + JSON.stringify(heavy) + '))'])));
    w.onmessage = () => { setTimeout(() => { w.terminate(); resolve({ worst, ticks }); }, 100); };
  });
</script>`;

(async () => {
  const srv = await serve((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(page); });
  const browser = await launch(); const p = await (await browser.newContext()).newPage(); await p.goto(srv.url);
  const main = await p.evaluate(() => window.onMain()), worker = await p.evaluate(() => window.onWorker());
  table([['where the 1 s job ran', 'longest gap between 16 ms ticks (ms)', 'ticks that ran', 'what the user would feel'],
    ['main thread', round(main.worst), main.ticks, 'frozen: no scrolling, clicks or animation'],
    ['Web Worker', round(worker.worst), worker.ticks, 'smooth: the page stayed responsive']]);
  console.log('\nA gap over 50 ms is a "long task". Input delay (INP) comes from tasks like this. Workers cannot touch the DOM, so send them data and receive results.');
  await browser.close(); srv.close();
})();
