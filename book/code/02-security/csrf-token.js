// csrf-token.js: the two classic anti-CSRF token patterns, with no dependencies.
//   1. Synchronizer token: a random token stored in the server-side session, sent back in a header or form field.
//   2. Signed double-submit: a token bound to the session by an HMAC, sent in a cookie AND a header. No server storage.
// Do not use the archived "csurf" package. Maintained options exist (for example csrf-csrf and csrf-sync, VERIFY).
// Run: node csrf-token.js
const crypto = require('crypto');

const same = (a, b) => {                                             // constant-time comparison avoids timing leaks
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// --- 1. Synchronizer token --------------------------------------------------------------------------------------
const newSyncToken = () => crypto.randomBytes(32).toString('base64url');   // store it in the session: session.csrf = token
const checkSyncToken = (session, sent) => Boolean(session && session.csrf) && same(session.csrf, sent);

// --- 2. Signed double-submit ------------------------------------------------------------------------------------
// Bind the token to the session id, so an attacker who can plant a cookie cannot invent a matching token.
const makeDoubleSubmit = (secret, sessionId) => {
  const nonce = crypto.randomBytes(16).toString('base64url');
  const mac = crypto.createHmac('sha256', secret).update(`${sessionId}!${nonce}`).digest('base64url');
  return `${nonce}.${mac}`;
};
const checkDoubleSubmit = (secret, sessionId, cookieToken, headerToken) => {
  if (!cookieToken || !headerToken || !same(cookieToken, headerToken)) return false;     // cookie and header must match
  const [nonce, mac] = String(cookieToken).split('.');
  const expected = crypto.createHmac('sha256', secret).update(`${sessionId}!${nonce}`).digest('base64url');
  return same(mac, expected);                                                             // and must be bound to this session
};

// --- Express-style middleware (the idea, shown for the synchronizer pattern) --------------------------------------
// Safe methods never change state, so they are not checked. Everything else needs the token in a custom header,
// which a plain cross-site HTML form cannot add.
const requireCsrf = (getSession) => (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (checkSyncToken(getSession(req), req.headers['x-csrf-token'])) return next();
  res.statusCode = 403;
  res.end('CSRF token missing or wrong');
};
module.exports = { newSyncToken, checkSyncToken, makeDoubleSubmit, checkDoubleSubmit, requireCsrf };

if (require.main === module) {
  const session = { csrf: newSyncToken() };
  console.log('sync   valid token  :', checkSyncToken(session, session.csrf));
  console.log('sync   wrong token  :', checkSyncToken(session, newSyncToken()));
  console.log('sync   no token     :', checkSyncToken(session, undefined));

  const secret = crypto.randomBytes(32);
  const token = makeDoubleSubmit(secret, 'session-A');
  console.log('double valid        :', checkDoubleSubmit(secret, 'session-A', token, token));
  console.log('double other session:', checkDoubleSubmit(secret, 'session-B', token, token));      // planted cookie fails
  const forged = `abc.${'x'.repeat(43)}`;
  console.log('double attacker pair:', checkDoubleSubmit(secret, 'session-A', forged, forged));    // matching but unsigned
  console.log('double mismatch     :', checkDoubleSubmit(secret, 'session-A', token, makeDoubleSubmit(secret, 'session-A')));
}
