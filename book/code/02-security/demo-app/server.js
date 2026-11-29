// demo-app/server.js: a tiny LOCAL app with INSECURE and SAFE versions of XSS, CSRF and CORS side by side.
// INSECURE: for demonstration only. It binds to 127.0.0.1 so it is not reachable from other machines. Never deploy it.
// Run: node demo-app/server.js          then open http://127.0.0.1:4000/
//      node demo-app/selftest.js        proves each insecure route is exploitable and each safe route is not
const http = require('http');
const crypto = require('crypto');
const { html } = require('../encode-output');
const { newSyncToken, checkSyncToken } = require('../csrf-token');
const { unsafeCors, makeSafeCors } = require('../cors-config');

const FRONTEND = 'http://127.0.0.1:4000';
const safeCors = makeSafeCors([FRONTEND]);
const sessions = new Map();                                         // session id -> { user, csrf }
const balances = { insecure: 1000, safe: 1000 };                    // what a CSRF attack would drain

const cookies = (req) => Object.fromEntries((req.headers.cookie || '').split(';').filter(Boolean).map((c) => c.trim().split('=')));
const sessionOf = (req, name) => sessions.get(cookies(req)[name]);
const send = (res, code, body, type = 'text/html; charset=utf-8') => { res.statusCode = code; res.setHeader('Content-Type', type); res.end(body); };

function route(req, res) {
  const url = new URL(req.url, FRONTEND);

  // ---- login: creates one cookie per variant -------------------------------------------------------------------
  if (url.pathname === '/login') {
    const a = crypto.randomUUID(), b = crypto.randomUUID();
    sessions.set(a, { user: 'asha' });
    sessions.set(b, { user: 'asha', csrf: newSyncToken() });
    res.setHeader('Set-Cookie', [
      `sid_insecure=${a}; Path=/`,                                  // INSECURE: no SameSite, readable by scripts
      `sid_safe=${b}; Path=/; HttpOnly; SameSite=Lax`,              // safe: HttpOnly and SameSite=Lax
    ]);
    return send(res, 200, JSON.stringify({ csrfToken: sessions.get(b).csrf }), 'application/json');
  }

  // ---- XSS ------------------------------------------------------------------------------------------------------
  const name = url.searchParams.get('name') || 'guest';
  if (url.pathname === '/xss/insecure') return send(res, 200, `<h1>Hello ${name}</h1>`);            // INSECURE: raw HTML
  if (url.pathname === '/xss/safe') {
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; object-src 'none'");
    return send(res, 200, `<h1>Hello ${html(name)}</h1>`);                                          // encoded, plus CSP
  }

  // ---- CSRF: a state-changing POST ------------------------------------------------------------------------------
  if (url.pathname === '/csrf/insecure/transfer' && req.method === 'POST') {
    if (!sessionOf(req, 'sid_insecure')) return send(res, 401, 'not logged in');
    balances.insecure -= 100;                                       // INSECURE: the cookie alone is enough
    return send(res, 200, `sent 100, balance ${balances.insecure}`);
  }
  if (url.pathname === '/csrf/safe/transfer' && req.method === 'POST') {
    const session = sessionOf(req, 'sid_safe');
    if (!session) return send(res, 401, 'not logged in');
    const origin = req.headers.origin;
    if (origin && origin !== FRONTEND) return send(res, 403, 'bad origin');                         // layer 1: Origin check
    if (!checkSyncToken(session, req.headers['x-csrf-token'])) return send(res, 403, 'bad csrf token'); // layer 2: token
    balances.safe -= 100;
    return send(res, 200, `sent 100, balance ${balances.safe}`);
  }

  // ---- CORS: private data behind a cookie -----------------------------------------------------------------------
  if (url.pathname === '/cors/insecure/profile') {
    return unsafeCors(req, res, () => send(res, 200, JSON.stringify({ email: 'asha@example.com' }), 'application/json'));
  }
  if (url.pathname === '/cors/safe/profile') {
    return safeCors(req, res, () => send(res, 200, JSON.stringify({ email: 'asha@example.com' }), 'application/json'));
  }

  send(res, 200, `<h1>Security demo (local only)</h1><ul>
    <li><a href="/xss/insecure?name=%3Cb%3Ebold%3C/b%3E">/xss/insecure</a> and <a href="/xss/safe?name=%3Cb%3Ebold%3C/b%3E">/xss/safe</a></li>
    <li>POST /csrf/insecure/transfer and /csrf/safe/transfer</li><li>GET /cors/insecure/profile and /cors/safe/profile</li></ul>`);
}

const createServer = () => http.createServer(route);
module.exports = { createServer, balances };
if (require.main === module) createServer().listen(4000, '127.0.0.1', () => console.log(`Demo on ${FRONTEND}  (INSECURE routes, local only)`));
