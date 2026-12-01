// mini-audit.js: a small automated accessibility checker, to show what automation can and cannot find. Run: node mini-audit.js (needs Playwright)
// It checks about a dozen rules that a program can decide. Real tools (axe-core, Lighthouse) check many more, and share the same limit:
// they cannot judge whether alt text is MEANINGFUL, whether focus order makes SENSE, or whether a custom widget WORKS with a screen reader.
const fs = require('fs'), path = require('path');
const { launch, axNodes } = require('./lib');

async function audit(page) {
  const issues = [];
  const add = (rule, sc, detail) => issues.push({ rule, sc, detail });
  const dom = await page.evaluate(() => {
    const L = (c) => { c = c / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const lum = (rgb) => 0.2126 * L(rgb[0]) + 0.7152 * L(rgb[1]) + 0.0722 * L(rgb[2]);
    const rgb = (s) => (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
    const out = { lang: document.documentElement.lang, title: document.title.trim(), imgNoAlt: [], badAlt: [], clickables: [], posTab: [], lowContrast: [], small: [], noOutline: [], headings: [], dupIds: [], vagueLinks: [] };
    document.querySelectorAll('img').forEach((i) => { if (!i.hasAttribute('alt')) out.imgNoAlt.push(i.getAttribute('src')); else if (/\.(jpe?g|png|gif|svg)$|^IMG_/i.test(i.alt)) out.badAlt.push(i.alt); });
    document.querySelectorAll('[onclick]').forEach((e) => { if (!/^(A|BUTTON|INPUT|SELECT|SUMMARY)$/.test(e.tagName) && !e.getAttribute('role')) out.clickables.push(e.textContent.trim().slice(0, 20) || e.tagName); });
    document.querySelectorAll('[tabindex]').forEach((e) => { if (Number(e.getAttribute('tabindex')) > 0) out.posTab.push(e.textContent.trim().slice(0, 20)); });
    document.querySelectorAll('p, span, a, div, button, label').forEach((e) => { if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
      const s = getComputedStyle(e); const fg = rgb(s.color); let bgEl = e, bg = [255, 255, 255]; while (bgEl) { const c = getComputedStyle(bgEl).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) { bg = rgb(c); break; } bgEl = bgEl.parentElement; }
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x); const ratio = (a + 0.05) / (b + 0.05); const size = parseFloat(s.fontSize), bold = Number(s.fontWeight) >= 700;
      const large = size >= 24 || (size >= 18.66 && bold); if (ratio < (large ? 3 : 4.5)) out.lowContrast.push(`${e.textContent.trim().slice(0, 24)} (${ratio.toFixed(2)})`); });
    document.querySelectorAll('a, button, input, [onclick]').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.width < 24 || r.height < 24) && e.tagName !== 'A') out.small.push(`${e.tagName.toLowerCase()} ${Math.round(r.width)}x${Math.round(r.height)}`); });
    const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1])); out.headings = hs;
    const ids = {}; document.querySelectorAll('[id]').forEach((e) => { ids[e.id] = (ids[e.id] || 0) + 1; }); out.dupIds = Object.keys(ids).filter((k) => ids[k] > 1);
    document.querySelectorAll('a').forEach((a) => { if (/^(click here|here|read more|more|link)$/i.test(a.textContent.trim())) out.vagueLinks.push(a.textContent.trim()); });
    return out;
  });
  if (!dom.lang) add('page has no lang attribute', '3.1.1', '<html> has no lang');
  if (!dom.title) add('page has no title', '2.4.2', '<title> is missing or empty');
  dom.imgNoAlt.forEach((s) => add('image has no alt attribute', '1.1.1', s));
  dom.badAlt.forEach((s) => add('alt text looks like a file name', '1.1.1', s));
  dom.clickables.forEach((s) => add('clickable element is not a button or link', '4.1.2 / 2.1.1', s));
  dom.posTab.forEach((s) => add('positive tabindex', '2.4.3', s));
  dom.lowContrast.forEach((s) => add('text contrast too low', '1.4.3', s));
  dom.small.forEach((s) => add('target smaller than 24 x 24', '2.5.8', s));
  dom.vagueLinks.forEach((s) => add('link text has no meaning out of context', '2.4.4', s));
  dom.dupIds.forEach((s) => add('duplicate id', '4.1.1 (obsolete) / 1.3.1', s));
  if (dom.headings[0] !== 1) add('first heading is not h1', 'best practice', 'starts at h' + dom.headings[0]);
  dom.headings.forEach((h, i) => { if (i && h - dom.headings[i - 1] > 1) add('heading level skipped', '1.3.1', `h${dom.headings[i - 1]} to h${h}`); });
  for (const n of await axNodes(page)) {                                       // checks that need the BROWSER's computed accessible name
    if (['button', 'link'].includes(n.role) && !n.name) add(`${n.role} has no accessible name`, '4.1.2', '(icon-only control)');
    if (['textbox', 'combobox', 'searchbox'].includes(n.role) && !n.name) add('form field has no accessible name', '1.3.1 / 4.1.2', n.role);
  }
  return issues;
}
(async () => {
  const browser = await launch(); const results = {};
  for (const f of ['bad-page.html', 'good-page.html']) {
    const page = await (await browser.newContext()).newPage(); await page.goto('file://' + path.join(__dirname, f));
    results[f] = await audit(page); await page.close();
  }
  for (const [f, issues] of Object.entries(results)) {
    console.log(`\n${f}: ${issues.length} automated findings`);
    issues.forEach((i) => console.log(`  ${i.rule.padEnd(46)} SC ${i.sc.padEnd(14)} ${i.detail}`));
  }
  console.log('\nWhat the good page still needs a human for: is the banner alt text accurate? Is the Tab order logical? Does the skip link become visible on focus? Does the page work with a screen reader and at 400% zoom? No rule above can answer those.');
  await browser.close();
})();
