// csrf-express.js: the CSRF token idea in Express. Needs: npm install express cookie-parser   (VERIFY)
// The token logic is in csrf-token.js. This file only wires it up. Prefer a maintained library in production.
const express = require('express');
const crypto = require('crypto');
const { newSyncToken, requireCsrf } = require('./csrf-token');

const app = express();
const sessions = new Map();                                        // use a real session store in production
const sessionOf = (req) => sessions.get((req.headers.cookie || '').match(/sid=([^;]+)/)?.[1]);

app.post('/login', (req, res) => {
  const sid = crypto.randomBytes(32).toString('base64url');
  const session = { user: 'asha', csrf: newSyncToken() };
  sessions.set(sid, session);
  res.setHeader('Set-Cookie', `sid=${sid}; Path=/; HttpOnly; Secure; SameSite=Lax`);   // layer 1: SameSite
  res.json({ csrfToken: session.csrf });                           // the page keeps this token in memory
});

app.use(requireCsrf(sessionOf));                                   // layer 2: every POST, PUT, PATCH, DELETE needs the token
app.post('/transfer', (req, res) => res.json({ ok: true }));
app.listen(3005);

// Client: send the token in a custom header. A cross-site HTML form cannot add custom headers, and a cross-origin
// fetch with one triggers a preflight that your CORS allowlist refuses.
//   await fetch('/transfer', { method: 'POST', credentials: 'include', headers: { 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' }, body: '{}' });
