// bundle-budget.js: fail CI when a build is bigger than the budget. Run: node bundle-budget.js [dist-folder] [budget.json]
// Without arguments it creates a small fake build, so you can see a pass and a fail. Sizes are gzip bytes, which is what is sent.
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');

const gzipSize = (file) => zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length;
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

function check(dir, budget) {
  const sizes = {};
  for (const f of walk(dir)) {
    const kind = path.extname(f).slice(1);
    sizes[kind] = (sizes[kind] || 0) + gzipSize(f);
  }
  return Object.entries(budget).map(([kind, limit]) => ({ kind, limit, size: sizes[kind] || 0, ok: (sizes[kind] || 0) <= limit }));
}
module.exports = { check };

if (require.main === module) {
  let dir = process.argv[2];
  const budget = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : { js: 30_000, css: 20_000 };   // bytes after gzip
  if (!dir) {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dist-'));
    const noise = (n) => Array.from({ length: n }, (_, i) => `function f${i}(a,b){return a*${i}+b/${i + 1}}`).join('\n');   // code-like text
    fs.writeFileSync(path.join(dir, 'main.js'), noise(900));
    fs.writeFileSync(path.join(dir, 'vendor.js'), noise(4000));          // a big dependency pushes the JS budget over
    fs.writeFileSync(path.join(dir, 'app.css'), noise(60).replace(/function f(\d+)\(a,b\)\{return[^}]*\}/g, '.c$1{margin:$1px;padding:$1px 4px}'));
  }
  let failed = false;
  for (const r of check(dir, budget)) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.kind.padEnd(4)} ${String(r.size).padStart(7)} B gzip, budget ${r.limit} B`);
    if (!r.ok) failed = true;
  }
  process.exitCode = failed ? 1 : 0;           // a non-zero exit code fails the CI job
}
