// code-splitting.js: load a heavy feature only when it is used. Run: node code-splitting.js (needs Playwright)
// Uses native ES modules and dynamic import(), so no bundler is needed to see the effect. A bundler (webpack, Vite, esbuild,
// Angular CLI) does the same split automatically at every import() it finds, and adds hashing and minification.
const { serve, launch, round, table } = require('./lib');

const chart = 'export function drawChart(el){ el.textContent = "chart ready"; }\n' + '// pretend this is a large charting library\n' + '/*' + 'x'.repeat(180_000) + '*/';
const main = {
  // Unoptimized: the chart module is imported statically, so it is downloaded and parsed on every page load.
  eager: `import { drawChart } from '/chart.js'; document.getElementById('open').onclick = () => drawChart(document.getElementById('out'));`,
  // Optimized: import() runs only when the user clicks, so the first load never pays for the chart.
  lazy: `document.getElementById('open').onclick = async () => { const { drawChart } = await import('/chart.js'); drawChart(document.getElementById('out')); };`,
};
const page = (v) => `<!doctype html><meta charset="utf-8"><button id="open">Show chart</button><div id="out"></div><script type="module" src="/main-${v}.js"></script>`;

(async () => {
  const srv = await serve((req, res) => {
    const p = req.url.split('?')[0];
    const send = (type, body) => { res.writeHead(200, { 'Content-Type': type }); res.end(body); };
    if (p === '/eager' || p === '/lazy') return send('text/html', page(p.slice(1)));
    if (p === '/main-eager.js') return send('text/javascript', main.eager);
    if (p === '/main-lazy.js') return send('text/javascript', main.lazy);
    if (p === '/chart.js') return send('text/javascript', chart);
    res.writeHead(404); res.end();
  });
  const browser = await launch();
  const rows = [['version', 'JavaScript downloaded at page load', 'requests at load', 'after clicking "Show chart"']];
  for (const v of ['eager', 'lazy']) {
    const page = await (await browser.newContext()).newPage();
    const bytes = []; page.on('response', async (r) => { if (r.url().endsWith('.js')) bytes.push((await r.body()).length); });
    await page.goto(`${srv.url}/${v}`, { waitUntil: 'networkidle' });
    const atLoad = bytes.reduce((a, b) => a + b, 0), count = bytes.length;
    await page.click('#open'); await page.waitForFunction(() => document.getElementById('out').textContent === 'chart ready');
    rows.push([v, `${round(atLoad / 1024)} KB`, count, `${round(bytes.reduce((a, b) => a + b, 0) / 1024)} KB total`]);
  }
  table(rows);
  console.log('\nThe lazy version moves the cost from "every visit" to "only users who open the chart".');
  await browser.close(); srv.close();
})();
