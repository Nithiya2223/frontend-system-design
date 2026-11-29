// cookie-session.js: a cookie-based session in 40 lines. Run: node cookie-session.js (Node only)
// The cookie holds only a random id. The data lives in a server-side store (a Map here, Redis in production),
// so the server can end a session at any moment. Compare: a signed token in a cookie cannot be revoked until it expires.
const http = require('http'), crypto = require('crypto');
const sessions = new Map();                                                       // session id -> { user, expires }
const parse = (h = '') => Object.fromEntries(h.split('; ').filter(Boolean).map((c) => c.split('=')));

const server = http.createServer((req, res) => {
  const sid = parse(req.headers.cookie).sid, s = sessions.get(sid);
  if (req.url === '/login') {
    const id = crypto.randomBytes(16).toString('hex');                            // unguessable, and NEW at login (stops session fixation)
    sessions.set(id, { user: 'asha', expires: Date.now() + 3600e3 });
    res.writeHead(200, { 'Set-Cookie': `sid=${id}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600` }); return res.end('logged in');
  }
  if (req.url === '/logout') { sessions.delete(sid); res.writeHead(200, { 'Set-Cookie': 'sid=; Max-Age=0; Path=/' }); return res.end('bye'); }
  if (!s || s.expires < Date.now()) { res.writeHead(401); return res.end('who are you?'); }
  res.writeHead(200); res.end(`hello ${s.user}`);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`; let cookie = '';
  const call = async (path, label) => { const r = await fetch(base + path, { headers: cookie ? { Cookie: cookie } : {} });
    const set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    console.log(`${label.padEnd(30)} ${r.status} ${await r.text()}${set ? `   [Set-Cookie: ${set.slice(0, 50)}...]` : ''}`); };
  await call('/me', 'no cookie yet');
  await call('/login', 'login');
  await call('/me', 'with the session cookie');
  const stolen = cookie; sessions.clear();                                          // the server ends every session (an admin "log out all")
  await call('/me', 'after the server ended it');
  console.log('A stateless signed token would still be accepted until it expires. A server-side session can be revoked at once.');
  server.close();
});
