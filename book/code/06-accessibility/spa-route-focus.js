// spa-route-focus.js: what a keyboard or screen reader user gets after a single-page-app route change. Run: node spa-route-focus.js (needs Playwright)
// (Names such as status, open and close are built into window, so give elements other ids.)
// A full page load resets focus, updates the title and makes a screen reader read the new page. A client-side route change does none of that by itself.
const { launch, serve, describeFocus } = require('./lib');
const app = (fixed) => `<!doctype html><html lang="en"><title>Home</title><body>
<nav><a href="/" id="home">Home</a> <a href="/orders" id="orders">Orders</a> <a href="/profile" id="profile">Profile</a></nav>
<div id="live" role="status" class="vh" style="position:absolute;left:-999px"></div>
<main id="view"><h1 id="h1" tabindex="-1">Home</h1><button>Home action</button></main>
<script>
  const titles = { '/': 'Home', '/orders': 'Orders', '/profile': 'Profile' };
  function render(path) {
    view.innerHTML = '<h1 id="h1" tabindex="-1">' + titles[path] + '</h1><button>' + titles[path] + ' action</button>';
    ${fixed ? `document.title = titles[path] + ' - Shop';                     // 1. the title names the page (WCAG 2.4.2)
    document.getElementById('h1').focus();                                  // 2. move focus to the new heading: next Tab continues INSIDE the new content
    live.textContent = titles[path] + ' page loaded';                      // 3. a live region says it out loud (the focus move usually reads the heading too)` : ''}
  }
  document.querySelector('nav').addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); history.pushState({}, '', a.getAttribute('href')); render(a.getAttribute('href')); });
</script>`;
(async () => {
  const servers = { A: await serve((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(app(false)); }), B: await serve((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(app(true)); }) };
  const browser = await launch(); const rows = [['version', 'document.title', 'focus is on', 'next Tab goes to', 'live region says']];
  for (const [name, fixed] of [['A. route change only', false], ['B. title + focus + announcement', true]]) {
    const p = await (await browser.newContext()).newPage(); await p.goto(servers[fixed ? 'B' : 'A'].url);
    await p.focus('#orders'); await p.keyboard.press('Enter');
    const title = await p.title(), focus = await describeFocus(p);
    await p.keyboard.press('Tab'); const next = await describeFocus(p);
    rows.push([name, title, focus, next, await p.evaluate(() => document.getElementById('live').textContent) || '(nothing)']);
    await p.close();
  }
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  rows.forEach((r) => console.log(r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()));
  console.log('\nIn A the title still says "Home", focus stays on the link that no longer matters, and a screen reader says nothing: the user does not know the page changed.');
  await browser.close(); servers.A.close(); servers.B.close();
})();
