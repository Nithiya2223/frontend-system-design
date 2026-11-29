// scan-secrets.js: look for secrets that were bundled into front-end build output. Run: node scan-secrets.js [folder]
// With no folder it scans a tiny fake build created in memory. A real check belongs in CI, and dedicated scanners
// (for example gitleaks or trufflehog, VERIFY) have far more rules than this.
const fs = require('fs');
const path = require('path');

const rules = [
  ['AWS access key id', /\bAKIA[0-9A-Z]{16}\b/],
  ['Private key block', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['Stripe live secret key', /\bsk_live_[0-9a-zA-Z]{16,}\b/],
  ['Generic "secret" assignment', /(?:secret|password|api[_-]?key)["']?\s*[:=]\s*["'][^"']{12,}["']/i],
  ['Source map reference', /\/\/# sourceMappingURL=\S+\.map/],            // not a secret, but it publishes your original source
];

function scanText(name, text) {
  const hits = [];
  for (const [label, re] of rules) {
    const m = re.exec(text);
    if (m) hits.push({ file: name, rule: label, sample: `${m[0].slice(0, 12)}...` });   // never print the whole secret
  }
  return hits;
}

function scanDir(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return scanDir(full);
    return /\.(js|mjs|css|html|map|json)$/.test(e.name) ? scanText(full, fs.readFileSync(full, 'utf8')) : [];
  });
}
module.exports = { scanText, scanDir };

if (require.main === module) {
  const hits = process.argv[2] ? scanDir(process.argv[2]) : [
    ...scanText('dist/app.js', 'const cfg={apiKey:"AKIAABCDEFGHIJKLMNOP"};\n//# sourceMappingURL=app.js.map'),
    ...scanText('dist/vendor.js', 'export const theme = "dark";'),                      // clean file: no hits
  ];
  if (hits.length === 0) console.log('no findings');
  for (const h of hits) console.log(`${h.file}: ${h.rule} (${h.sample})`);
  process.exitCode = hits.some((h) => h.rule !== 'Source map reference') ? 1 : 0;       // fail CI on real secrets
}
