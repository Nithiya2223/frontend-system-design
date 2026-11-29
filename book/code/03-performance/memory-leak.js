// memory-leak.js: a component that adds a global listener and never removes it keeps its whole DOM alive after it is "destroyed".
// Run: node memory-leak.js (needs Playwright). We count live DOM nodes and event listeners with the DevTools protocol after a forced GC.
const { serve, launch, table } = require('./lib');

const page = `<!doctype html><meta charset="utf-8"><div id="host"></div>
<script>
  // A "component": builds 20 DOM nodes and reacts to window resize.
  function mount(host, cleanUp) {
    const el = document.createElement('div');
    for (let i = 0; i < 20; i += 1) { const c = document.createElement('span'); c.textContent = 'cell ' + i; el.append(c); }
    host.append(el);
    const onResize = () => { el.firstChild.textContent = 'resized ' + window.innerWidth; };      // the closure keeps "el" and its 20 children alive
    window.addEventListener('resize', onResize);
    return () => { el.remove(); if (cleanUp) window.removeEventListener('resize', onResize); };    // unmount
  }
  window.run = (cleanUp, n) => { const host = document.getElementById('host'); for (let i = 0; i < n; i += 1) mount(host, cleanUp)(); };
</script>`;

(async () => {
  const srv = await serve((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(page); });
  const browser = await launch();
  const rows = [['version', 'components mounted and unmounted', 'DOM nodes still alive', 'event listeners still alive']];
  for (const [label, clean] of [['unmount forgets the listener', false], ['unmount removes the listener', true]]) {
    const page = await (await browser.newContext()).newPage(); await page.goto(srv.url);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage');
    const before = await cdp.send('Memory.getDOMCounters');            // baseline AFTER a garbage collection, so the numbers are comparable
    await page.evaluate(([c, n]) => window.run(c, n), [clean, 500]);
    await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
    const after = await cdp.send('Memory.getDOMCounters');
    rows.push([label, 500, Math.max(0, after.nodes - before.nodes), Math.max(0, after.jsEventListeners - before.jsEventListeners)]);
  }
  table(rows);
  console.log('\nEvery component was removed from the page, but the leaky version still holds about 41 nodes per component (elements and text nodes). In a long-lived single-page app this grows until the tab slows down or crashes.');
  console.log('Fix: remove what you add (listeners, timers, observers, subscriptions), or use AbortController: addEventListener(type, fn, { signal }) and abort on unmount.');
  await browser.close(); srv.close();
})();
