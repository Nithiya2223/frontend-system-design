// media-preferences.js: one page that respects the user's operating-system settings. Run: node media-preferences.js (needs Playwright)
// We switch Chromium's emulated settings and read the result. prefers-reduced-motion, prefers-color-scheme, prefers-contrast, forced-colors.
const { launch } = require('./lib');
const css = `
  :root { --bg: #fff; --fg: #1a1a1a; --accent: #0b57d0; --border: #767676; }
  @media (prefers-color-scheme: dark) { :root { --bg: #121212; --fg: #ececec; --accent: #8ab4f8; --border: #9aa0a6; } }
  @media (prefers-contrast: more) { :root { --fg: #000; --border: #000; } @media (prefers-color-scheme: dark) { :root { --fg: #fff; --border: #fff; } } }
  body { background: var(--bg); color: var(--fg); }
  .card { border: 2px solid var(--border); }
  .spin { animation: spin 1s linear infinite; }
  .slide { transition: transform 600ms; }
  @media (prefers-reduced-motion: reduce) { .spin { animation: none; } .slide { transition: none; } }
  @media (forced-colors: active) { .card { border: 2px solid CanvasText; } }`;
(async () => {
  const browser = await launch(); const page = await (await browser.newContext()).newPage();
  await page.setContent(`<!doctype html><html lang="en"><title>t</title><style>${css}</style><body><div class="card spin slide">content</div>`);
  const read = () => page.evaluate(() => { const c = document.querySelector('.card'), s = getComputedStyle(c); return { anim: s.animationName, trans: s.transitionDuration, bg: getComputedStyle(document.body).backgroundColor, fg: s.color, border: s.borderTopColor }; });
  const rows = [['setting', 'animation', 'transition', 'background', 'text', 'border']];
  for (const [name, emu] of [['defaults', {}], ['reduced motion', { reducedMotion: 'reduce' }], ['dark mode', { colorScheme: 'dark' }], ['more contrast', { contrast: 'more' }], ['dark and more contrast', { colorScheme: 'dark', contrast: 'more' }], ['forced colors (Windows high contrast)', { forcedColors: 'active' }]]) {
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light', contrast: 'no-preference', forcedColors: 'none', ...emu });
    const r = await read(); rows.push([name, r.anim, r.trans, r.bg, r.fg, r.border]);
  }
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  rows.forEach((r) => console.log(r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()));
  await browser.close();
})();
