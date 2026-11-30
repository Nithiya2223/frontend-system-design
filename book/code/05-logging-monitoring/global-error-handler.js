// global-error-handler.js: catch what the page throws, even outside any try/catch. Run: node global-error-handler.js (needs Playwright)
// A cross-site script is served from a second origin (another port) to show the "Script error." problem and its fix.
const { serve, launch } = require('./lib');
(async () => {
  const cdn = await serve((req, res) => {                                                 // a "CDN" origin
    const h = { 'Content-Type': 'text/javascript' };
    if (req.url.startsWith('/cors.js')) h['Access-Control-Allow-Origin'] = '*';            // the CDN must opt in with a CORS header
    res.writeHead(200, h); res.end('function fromCdn() { throw new TypeError("cdn widget failed"); }\nsetTimeout(fromCdn, 10);');
  });
  const app = await serve((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`<!doctype html><title>t</title><script>
      window.__reports = [];
      const send = (r) => window.__reports.push(r);
      // 1. Runtime errors. Fires for uncaught exceptions, including ones inside timers and event handlers.
      window.onerror = (message, source, line, col, error) => { send({ via: 'onerror', message: String(message), where: source ? source.replace(/^.*\\//, '') + ':' + line : '(hidden)', stack: error ? 'yes' : 'no' }); };
      // 2. Rejected promises nobody handled. onerror does NOT see these.
      addEventListener('unhandledrejection', (e) => send({ via: 'unhandledrejection', message: String(e.reason && e.reason.message || e.reason), stack: e.reason && e.reason.stack ? 'yes' : 'no' }));
      // 3. Failed resources (images, scripts, styles). These events do not bubble, so listen in the CAPTURE phase.
      addEventListener('error', (e) => { if (e.target && e.target !== window) send({ via: 'resource error', message: e.target.tagName.toLowerCase() + ' failed', where: e.target.src || e.target.href }); }, true);
    </script>
    <img src="/missing.png">
    <button id="b" onclick="null.click()">go</button>
    <script src="${cdn.url}/plain.js"></script>
    <script src="${cdn.url}/cors.js" crossorigin="anonymous"></script>
    <script>
      setTimeout(() => { throw new Error('thrown in a timer'); }, 20);
      Promise.reject(new Error('rejected and never caught'));
      (async () => { await fetch('/api/data'); throw new Error('async function failed after await'); })();   // no try/catch, no .catch()
    </script>`);
  });
  const browser = await launch(); const page = await (await browser.newContext()).newPage();
  await page.goto(app.url); await page.click('#b'); await page.waitForTimeout(300);
  console.log('what the global handlers received:');
  for (const r of await page.evaluate(() => window.__reports)) console.log(`  ${r.via.padEnd(18)} ${String(r.message).slice(0, 40).padEnd(42)} ${(r.where || '').padEnd(14)} ${r.stack ? 'stack: ' + r.stack : ''}`);
  console.log('\nNote the two CDN lines: the script served WITHOUT crossorigin and CORS is reduced to "Script error." with no file, line or stack.');
  await browser.close(); app.close(); cdn.close();
})();
