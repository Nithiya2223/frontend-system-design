// csp-nonce-server.js: a strict CSP with a fresh nonce on every response (Node built-ins only).
// Run: node csp-nonce-server.js     (starts, requests the page twice, prints the result, exits)
const http = require('http');
const crypto = require('crypto');

function createServer() {
  return http.createServer((req, res) => {
    const nonce = crypto.randomBytes(16).toString('base64');          // unpredictable, new for every response
    res.setHeader('Content-Security-Policy', [
      "default-src 'self'",
      `script-src 'nonce-${nonce}' 'strict-dynamic'`,                  // only scripts that carry this nonce may run
      "object-src 'none'",
      "base-uri 'self'",                                               // stop an injected <base> from redirecting relative URLs
      "frame-ancestors 'none'",
    ].join('; '));
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(`<!doctype html><title>CSP demo</title>
<script nonce="${nonce}">document.title = 'allowed: has the nonce';</script>
<script>/* blocked: an injected script has no nonce */</script>`);
  });
}
module.exports = { createServer };

if (require.main === module) {
  const server = createServer().listen(0, '127.0.0.1', async () => {
    const url = `http://127.0.0.1:${server.address().port}/`;
    const seen = [];
    for (let i = 0; i < 2; i += 1) {
      const res = await fetch(url);
      const csp = res.headers.get('content-security-policy');
      const nonce = /nonce-([^']+)'/.exec(csp)[1];
      const body = await res.text();
      seen.push(nonce);
      console.log(`response ${i + 1}: nonce ${nonce}, appears in HTML: ${body.includes(`nonce="${nonce}"`)}`);
    }
    console.log('nonces differ between responses:', seen[0] !== seen[1]);
    server.close();
  });
}
