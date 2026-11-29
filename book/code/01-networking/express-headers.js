// express-headers.js: Express middleware that sets recommended security and caching headers.
// Demo with no install:   node express-headers.js
// As a real server:       npm install && node express-headers.js serve

function securityHeaders() {
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self' https://api.example.com",
    "frame-ancestors 'none'",
  ].join('; ');

  return (req, res, next) => {
    res.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains'); // add "preload" only after testing
    res.set('Content-Security-Policy', csp);
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');                                        // legacy twin of frame-ancestors
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.set('Cross-Origin-Opener-Policy', 'same-origin');                      // VERIFY: can break sign-in popups
    res.set('X-XSS-Protection', '0');                                          // legacy filter off, CSP does the work
    next();
  };
}

function cachePolicy() {
  return (req, res, next) => {
    if (/\.[0-9a-f]{8,}\.(js|css|woff2)$/.test(req.path)) {
      res.set('Cache-Control', 'public, max-age=31536000, immutable');         // fingerprinted file: never changes
    } else if (req.path.startsWith('/api/')) {
      res.set('Cache-Control', 'private, no-cache');                           // personal data: store, but always revalidate
      res.vary('Origin');                                                      // keep one cached copy per requesting origin
    } else {
      res.set('Cache-Control', 'no-cache');                                    // HTML: revalidate so new deploys appear
    }
    next();
  };
}

if (process.argv[2] === 'serve') {
  const express = require('express');
  const app = express();
  app.disable('x-powered-by');                                                 // do not advertise the framework
  app.use(securityHeaders(), cachePolicy());
  app.get('/', (req, res) => res.send('<h1>Hello</h1>'));
  app.get('/api/me', (req, res) => res.json({ name: 'Asha' }));
  app.listen(3003, () => console.log('http://localhost:3003  (inspect headers in DevTools, Network tab)'));
} else {
  // Demo: run the middleware against a fake response object and print what it sets.
  for (const path of ['/', '/api/me', '/assets/app.3f9a1c7e.js']) {
    const headers = {};
    const res = { set: (k, v) => { headers[k] = v; }, vary: (k) => { headers.Vary = k; } };
    securityHeaders()({ path }, res, () => cachePolicy()({ path }, res, () => {}));
    console.log(`\nGET ${path}`);
    for (const [k, v] of Object.entries(headers)) console.log(`  ${k}: ${v}`);
  }
}
