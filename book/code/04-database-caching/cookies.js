// cookies.js: cookie attributes in action, in a real browser. Run: node cookies.js (needs Playwright)
// One server sets cookies with different attributes. We then see (a) what JavaScript can read, (b) what the server receives
// per path, (c) what a CROSS-SITE page makes the browser send (127.0.0.1 and localhost are different sites), (d) the size limit.
const { serve, launch, table } = require('./lib');
let lastCookieHeader = '';
(async () => {
  const srv = await serve((req, res) => {
    lastCookieHeader = req.headers.cookie || '';
    const h = { 'Content-Type': 'text/html', 'Access-Control-Allow-Origin': req.headers.origin || '*', 'Access-Control-Allow-Credentials': 'true' };
    if (req.url === '/set') h['Set-Cookie'] = ['plain=1; Path=/', 'httponly=1; Path=/; HttpOnly', 'secure=1; Path=/; Secure', 'admin=1; Path=/admin',
      'short=1; Path=/; Max-Age=1', 'lax=1; Path=/; SameSite=Lax', 'strict=1; Path=/; SameSite=Strict', 'none=1; Path=/; SameSite=None; Secure'];
    res.writeHead(200, h); res.end('<!doctype html><title>t</title>ok');
  });
  const port = srv.url.split(':').pop(); const same = srv.url, other = `http://localhost:${port}`;
  const browser = await launch(); const ctx = await browser.newContext(); const page = await ctx.newPage();
  const names = (h) => h.split('; ').filter(Boolean).map((c) => c.split('=')[0]).join(', ') || '(none)';

  await page.goto(`${same}/set`);
  console.log('set by the server       : plain httponly secure admin(Path=/admin) short(Max-Age=1) lax strict none\n');
  console.log('document.cookie sees    :', names(await page.evaluate(() => document.cookie)), ' <- no httponly');
  await page.goto(`${same}/`); console.log('server receives for /   :', names(lastCookieHeader), ' <- no admin: wrong Path');
  await page.goto(`${same}/admin/panel`); console.log('server receives /admin/:', names(lastCookieHeader));
  await page.waitForTimeout(1200); await page.goto(`${same}/`);
  console.log('after 1.2 s             :', names(lastCookieHeader), ' <- short has expired (Max-Age)');

  // Same-site fetch vs cross-site fetch: which cookies does the browser attach?
  await page.goto(`${same}/`); await page.evaluate((u) => fetch(u, { credentials: 'include' }), `${same}/x`);
  const sameSite = names(lastCookieHeader);
  await page.goto(`${other}/`); await page.evaluate((u) => fetch(u, { credentials: 'include' }).catch(() => {}), `${same}/x`);
  console.log('\nfetch from the SAME site sends  :', sameSite);
  console.log('fetch from ANOTHER site sends   :', names(lastCookieHeader), ' <- only SameSite=None. No attribute means Lax in Chrome');

  // Size limit and cost: one cookie over 4096 bytes is rejected, and every cookie is sent with EVERY matching request.
  await page.goto(`${same}/`);
  const stored = await page.evaluate(() => { document.cookie = 'big=' + 'x'.repeat(5000) + '; Path=/'; document.cookie = 'ok=' + 'x'.repeat(3000) + '; Path=/'; return document.cookie.split('; ').map((c) => c.split('=')[0]); });
  console.log('\nstored after writing a 5000 and a 3000 byte value:', stored.join(', '), ' <- the 5000 one was dropped');
  await page.evaluate(() => fetch('/y')); const perRequest = lastCookieHeader.length;
  console.log(`cookie header on each request now: ${perRequest} bytes, so 30 requests upload ${(perRequest * 30 / 1024).toFixed(0)} KB just for cookies`);
  await browser.close(); srv.close();
})();
