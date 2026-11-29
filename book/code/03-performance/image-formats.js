// image-formats.js: compare PNG, JPEG and WebP sizes for the same picture, using the browser's own encoders.
// Run: node image-formats.js (needs Playwright). The picture is synthetic (gradients and shapes with mild noise), so the
// ratios are an illustration, not a benchmark: always test your own images. Chromium cannot encode AVIF from a canvas.
const { launch, table } = require('./lib');

(async () => {
  const browser = await launch();
  const page = await (await browser.newContext()).newPage();
  const sizes = await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 800;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 1200, 800); grad.addColorStop(0, '#2a4d69'); grad.addColorStop(0.5, '#e8b44c'); grad.addColorStop(1, '#a8325e');
    g.fillStyle = grad; g.fillRect(0, 0, 1200, 800);
    for (let i = 0; i < 60; i += 1) { g.fillStyle = `hsla(${(i * 37) % 360},60%,${30 + (i % 5) * 10}%,0.55)`; g.beginPath(); g.arc((i * 211) % 1200, (i * 97) % 800, 40 + (i % 7) * 18, 0, 7); g.fill(); }
    const px = g.getImageData(0, 0, 1200, 800); let s = 12345;        // sensor-like noise: real photos are never perfectly smooth
    for (let i = 0; i < px.data.length; i += 4) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const n = ((s >>> 24) % 9) - 4; px.data[i] += n; px.data[i + 1] += n; px.data[i + 2] += n; }
    g.putImageData(px, 0, 0);
    const blob = (type, q) => new Promise((r) => c.toBlob(r, type, q));
    const out = {};
    for (const [label, type, q] of [['PNG (lossless)', 'image/png'], ['JPEG q=0.85', 'image/jpeg', 0.85], ['WebP q=0.85', 'image/webp', 0.85], ['WebP q=0.75', 'image/webp', 0.75]]) {
      const b = await blob(type, q); out[label] = { size: b.size, type: b.type };
    }
    return out;
  });
  const png = sizes['PNG (lossless)'].size;
  table([['format', 'size', 'vs PNG', 'encoded as'], ...Object.entries(sizes).map(([k, v]) => [k, `${(v.size / 1024).toFixed(0)} KB`, `${(100 * v.size / png).toFixed(0)}%`, v.type])]);
  console.log('\nRule of thumb: photos -> AVIF or WebP with a JPEG fallback; logos and icons -> SVG; screenshots with flat colour -> WebP or PNG.');
  await browser.close();
})();
