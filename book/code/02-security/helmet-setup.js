// helmet-setup.js: security headers in Express with Helmet. Needs: npm install express helmet   (VERIFY current options)
// Run: node helmet-setup.js     then look at the response headers of http://localhost:3004/
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');

const app = express();
app.disable('x-powered-by');

// A fresh nonce for every response; templates use res.locals.cspNonce in <script nonce="...">.
app.use((req, res, next) => { res.locals.cspNonce = crypto.randomBytes(16).toString('base64'); next(); });

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,                                            // Helmet's sensible defaults, then our changes
    directives: {
      'script-src': ["'self'", (req, res) => `'nonce-${res.locals.cspNonce}'`, "'strict-dynamic'"],
      'object-src': ["'none'"],
      'frame-ancestors': ["'none'"],
      'connect-src': ["'self'", 'https://api.example.com'],
      'report-uri': ['/csp-report'],                              // VERIFY: report-to is the newer mechanism
    },
  },
  strictTransportSecurity: { maxAge: 63072000, includeSubDomains: true },   // add preload only after testing every subdomain
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  // X-Content-Type-Options: nosniff and the other defaults are already on.
}));

// Helmet does not set Permissions-Policy by default (VERIFY), so add it yourself:
app.use((req, res, next) => { res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)'); next(); });

app.use(express.json({ type: ['application/json', 'application/csp-report'] }));
app.post('/csp-report', (req, res) => { console.log('CSP violation:', JSON.stringify(req.body).slice(0, 300)); res.sendStatus(204); });

app.get('/', (req, res) => res.send(`<h1>Hello</h1><script nonce="${res.locals.cspNonce}">console.log('runs')</script>`));
app.listen(3004, () => console.log('http://localhost:3004'));
