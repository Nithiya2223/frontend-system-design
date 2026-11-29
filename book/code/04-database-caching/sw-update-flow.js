// sw-update-flow.js: install -> waiting -> activate, versioned caches, and a user-approved update. Run: node sw-update-flow.js
// A real service worker in headless Chromium. Version "v1" is live; then the server starts serving "v2" of sw.js.
const { serve, launch } = require('./lib');
let version = 'v1';
const sw = (v) => `
const VERSION = '${v}', CACHE = 'static-' + VERSION;
self.addEventListener('install', (e) => {                                           // runs once per new version
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/app.js'])));               // precache. If this fails, the install fails.
  // No skipWaiting() here: the new version WAITS until the old one has no open pages, or the user agrees.
});
self.addEventListener('activate', (e) => e.waitUntil(                               // the old version is gone: tidy up its caches
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('static-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())));                                            // take control of open pages now
self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();                                // the page said: update now
  if (e.data === 'VERSION') e.ports[0].postMessage(VERSION);
});
self.addEventListener('fetch', (e) => { if (new URL(e.request.url).pathname === '/app.js') e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))); });`;

(async () => {
  const srv = await serve((req, res) => {
    if (req.url === '/sw.js') { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' }); return res.end(sw(version)); }
    if (req.url === '/app.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end('/* app ' + version + ' */'); }
    res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>t</title><script src="/app.js"></script>');
  });
  const browser = await launch(); const page = await (await browser.newContext()).newPage(); await page.goto(srv.url);
  const snapshot = (label) => page.evaluate(async (label) => {
    const reg = await navigator.serviceWorker.getRegistration();
    const ask = (w) => new Promise((ok) => { if (!w) return ok('-'); const ch = new MessageChannel(); ch.port1.onmessage = (e) => ok(e.data); w.postMessage('VERSION', [ch.port2]); });
    return `${label.padEnd(34)} controlling page: ${(await ask(navigator.serviceWorker.controller)).padEnd(3)} waiting: ${reg.waiting ? 'yes' : 'no '}  caches: ${(await caches.keys()).sort().join(', ')}`;
  }, label);

  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; });
  await page.reload();                                                                  // the first page load was not controlled yet
  console.log(await snapshot('1. v1 installed and active'));

  version = 'v2';                                                                      // deploy: sw.js now differs byte for byte
  await page.evaluate(async () => { const reg = await navigator.serviceWorker.getRegistration(); await reg.update();
    await new Promise((ok) => { const w = reg.installing || reg.waiting; if (!w || w.state === 'installed') return ok(); w.addEventListener('statechange', () => w.state === 'installed' && ok()); }); });
  console.log(await snapshot('2. v2 downloaded, installed, waiting'));

  await page.evaluate(() => new Promise(async (ok) => {                                // the user clicks "Update now"
    const reg = await navigator.serviceWorker.getRegistration();
    navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true });
    reg.waiting.postMessage('SKIP_WAITING'); }));
  await page.waitForTimeout(1000);
  console.log(await snapshot('3. user accepted: v2 activated'));
  console.log('\nThe open page still runs the OLD app.js it loaded earlier. Reload it, or wait for the next visit, to run the new code.');
  await browser.close(); srv.close();
})();
