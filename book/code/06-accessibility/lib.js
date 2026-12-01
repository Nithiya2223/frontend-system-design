// lib.js: small helpers shared by the Chapter 6 browser demos. Needs Playwright:
//   npm install && npx playwright install chromium     (run once in this folder)
'use strict';
const http = require('http');

function loadPlaywright() {
  for (const name of ['playwright', 'playwright-core']) {
    try { return require(name); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
  }
  throw new Error('Playwright is not installed. Run: npm install playwright && npx playwright install chromium');
}

async function launch() {
  const { chromium } = loadPlaywright();
  const asRoot = typeof process.getuid === 'function' && process.getuid() === 0;
  return chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: asRoot ? ['--no-sandbox'] : [] });
}

// A throw-away local server on a free port. `handler(req, res)` is a normal Node request handler.
function serve(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, '127.0.0.1', () => resolve({
      url: `http://127.0.0.1:${server.address().port}`,
      close: () => { server.closeAllConnections?.(); server.close(); },
      server,
    }));
  });
}

// A real, detailed image without any tool: a PNG of pseudo-random pixels (high entropy, so it is large and Chrome counts it
// as a Largest Contentful Paint candidate. Flat-colour images are ignored as "low entropy").
function makePng(w, h, seed = 7) {
  const zlib = require('zlib');
  let x = seed; const next = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x >>> 24; };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) { raw[y * (w * 3 + 1)] = 0; for (let i = 0; i < w * 3; i += 1) raw[y * (w * 3 + 1) + 1 + i] = next(); }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(Buffer.concat([Buffer.from(type), data])) >>> 0);
    return Buffer.concat([len, Buffer.from(type), data, crc]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;   // 8-bit RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 1 })), chunk('IEND', Buffer.alloc(0))]);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const delayed = (ms, fn) => setTimeout(fn, ms);                       // "this resource is slow": answer after ms
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const round = (n, d = 0) => (n === null || n === undefined || Number.isNaN(n) ? 'n/a' : Number(n).toFixed(d));

// Run `fn(page)` in a fresh browser context (no cache, no cookies) `times` times; return the list of results.
async function repeat(times, fn, contextOptions = {}) {
  const browser = await launch();
  try {
    const out = [];
    for (let i = 0; i < times; i += 1) {
      const ctx = await browser.newContext(contextOptions);
      const page = await ctx.newPage();
      out.push(await fn(page, ctx));
      await ctx.close();
    }
    return out;
  } finally { await browser.close(); }
}

// Print an aligned text table: rows is an array of arrays, the first row is the header.
function table(rows) {
  const w = rows[0].map((_, c) => Math.max(...rows.map((r) => String(r[c]).length)));
  rows.forEach((r, i) => {
    console.log(r.map((cell, c) => String(cell).padEnd(w[c])).join('  ').trimEnd());
    if (i === 0) console.log(w.map((n) => '-'.repeat(n)).join('  '));
  });
}
// Wait (up to 8 s) until the browser has recorded a paint entry, then return its time in ms. Needed because a blocking
// script or stylesheet can delay the first paint until AFTER the load event has fired.
const paintTime = (page, name = 'first-contentful-paint') => page.evaluate((n) => new Promise((resolve) => {
  const find = () => performance.getEntriesByName(n)[0];
  if (find()) return resolve(find().startTime);
  new PerformanceObserver((list, obs) => { const e = list.getEntriesByName(n)[0]; if (e) { obs.disconnect(); resolve(e.startTime); } })
    .observe({ type: 'paint', buffered: true });
  setTimeout(() => resolve(null), 8000);
}), name);

// ---- Accessibility helpers (Chapter 6) ------------------------------------------------------------------------------------------
// axNodes(page): what the browser exposes to assistive technology, read from Chrome's accessibility tree through the DevTools protocol.
// Each node has a role, an accessible name, an accessible description and properties such as focusable, expanded, invalid, required.
async function axNodes(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Accessibility.enable');
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  return nodes.filter((n) => !n.ignored && !['StaticText', 'InlineTextBox', 'LineBreak'].includes(n.role.value)).map((n) => {
    const props = Object.fromEntries((n.properties || []).map((p) => [p.name, p.value.value]));
    return { role: n.role.value, name: n.name?.value || '', description: n.description?.value || '', props, backendDOMNodeId: n.backendDOMNodeId };
  });
}
// describeFocus(page): a short label for the element that has keyboard focus right now.
const describeFocus = (page) => page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return '(page)';
  const n = e.getAttribute('aria-label') || e.textContent.trim().slice(0, 24) || e.id || e.tagName; return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''} "${n}"`; });
// tabOrder(page, count): press Tab count times and report where focus lands each time.
async function tabOrder(page, count) { const out = []; for (let i = 0; i < count; i += 1) { await page.keyboard.press('Tab'); out.push(await describeFocus(page)); } return out; }

module.exports = { axNodes, describeFocus, tabOrder, makePng, paintTime, launch, serve, sleep, delayed, median, round, repeat, table, loadPlaywright };
