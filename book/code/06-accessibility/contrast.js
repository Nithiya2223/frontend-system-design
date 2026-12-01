// contrast.js: the WCAG contrast ratio, checked against the thresholds, with a fix. Run: node contrast.js (Node only)
// Formula (WCAG 2.x): ratio = (L1 + 0.05) / (L2 + 0.05) where L is the relative luminance of the lighter (L1) and darker (L2) colour.
const hex = (h) => { const n = parseInt(h.replace('#', '').replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lin = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };          // sRGB channel to linear light
const lum = (rgb) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
const ratio = (a, b) => { const [x, y] = [lum(hex(a)), lum(hex(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
// A simple fix: darken the LIGHTER colour's partner until the pair passes, keeping the hue close.
// Light text on a mid-tone background: darken the background. Dark text on a light background: darken the text.
function fix(fg, bg, target = 4.5) {
  const lightText = lum(hex(fg)) > lum(hex(bg)); let rgb = hex(lightText ? bg : fg);
  for (let i = 0; i < 100 && ratio(lightText ? fg : toHex(rgb), lightText ? toHex(rgb) : bg) < target; i += 1) rgb = rgb.map((v) => v * 0.96);
  const out = toHex(rgb); return { value: out, label: lightText ? `background ${out}` : `text ${out}`, ratio: lightText ? ratio(fg, out) : ratio(out, bg) };
}
const pairs = [['body text, black on white', '#000000', '#ffffff'], ['grey text #767676 on white', '#767676', '#ffffff'], ['grey text #777777 on white', '#777777', '#ffffff'],
  ['placeholder #999999 on white', '#999999', '#ffffff'], ['link blue #0645ad on white', '#0645ad', '#ffffff'], ['white on brand blue #1a73e8', '#ffffff', '#1a73e8'],
  ['white on orange #ff9800', '#ffffff', '#ff9800'], ['error red #d93025 on white', '#d93025', '#ffffff'], ['light grey border #cccccc on white (UI)', '#cccccc', '#ffffff'],
  ['dark mode: #9aa0a6 on #202124', '#9aa0a6', '#202124']];
console.log('pair'.padEnd(42), 'ratio  text 4.5  large 3  UI 3  AAA 7   suggested fix');
for (const [name, fg, bg] of pairs) {
  const r = ratio(fg, bg), ok = (t) => (r >= t ? 'pass' : 'FAIL');
  console.log(name.padEnd(42), r.toFixed(2).padStart(5), ' ', ok(4.5).padEnd(8), ok(3).padEnd(8), ok(3).padEnd(6), ok(7).padEnd(6), r < 4.5 ? (() => { const f = fix(fg, bg, name.includes('(UI)') ? 3 : 4.5); return `${name.includes('(UI)') ? f.label.replace('text', 'border') : f.label} (${f.ratio.toFixed(2)})`; })() : '');
}
console.log('\nNormal text needs 4.5:1, large text (18 pt, or 14 pt bold) and user interface parts such as borders, icons and focus rings need 3:1.');
console.log('Contrast is not everything: a ratio ignores font weight and size. Treat it as the minimum, then check real text on real backgrounds.');
