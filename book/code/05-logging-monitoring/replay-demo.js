// replay-demo.js: record a checkout form session and check that no personal data was captured. Run: node replay-demo.js (needs Playwright)
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { serve, launch } = require('./lib');
const lib = fs.readFileSync(path.join(__dirname, 'replay-recorder.js'), 'utf8');
(async () => {
  const srv = await serve((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(`<!doctype html><title>t</title><body>
    <h1>Checkout</h1><p class="pii">Deliver to: Asha Kumar, 12 Lake Road, Chennai</p>
    <form><input name="email"><input name="password" type="password"><input name="card"><button id="pay" type="button">Pay</button></form>
    <ul id="items"></ul><script>${lib}</script>`); });
  const browser = await launch(); const page = await (await browser.newContext()).newPage(); await page.goto(srv.url);
  await page.evaluate(() => { window.rec = startRecording(); });
  await page.fill('[name=email]', 'asha@example.com'); await page.fill('[name=password]', 'hunter2-secret'); await page.fill('[name=card]', '4111111111111111');
  await page.click('#pay'); await page.evaluate(() => { document.getElementById('items').innerHTML = '<li>Order placed</li>'; });
  await page.waitForTimeout(100);
  const events = await page.evaluate(() => rec.events); const json = JSON.stringify(events);
  const by = events.reduce((m, e) => ({ ...m, [e.type]: (m[e.type] || 0) + 1 }), {});
  console.log('recorded events by type:', JSON.stringify(by));
  console.log(`payload: ${json.length} bytes raw, ${zlib.gzipSync(json).length} bytes gzipped (for a session of a few seconds)`);
  for (const secret of ['asha@example.com', 'hunter2-secret', '4111111111111111', 'Asha Kumar', '12 Lake Road']) console.log(`  contains "${secret}": ${json.includes(secret)}`);
  console.log('first snapshot, masked:', events[0].html.replace(/\s+/g, ' ').slice(0, 220), '...');
  await browser.close(); srv.close();
})();
