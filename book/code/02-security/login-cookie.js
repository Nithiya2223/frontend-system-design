// login-cookie.js: a login endpoint with a server-side session in an HttpOnly cookie (Node built-ins only).
// Shows: password hashing, a generic error, a NEW session id at login (stops fixation), rate limiting, and logout.
// Run: node login-cookie.js          (starts a server, runs a scripted client, prints what happened)
const http = require('http');
const crypto = require('crypto');

const salt = crypto.randomBytes(16);
const users = { asha: crypto.scryptSync('correct horse battery', salt, 32) };   // never store plain passwords
const sessions = new Map();
const attempts = new Map();                                                      // "ip:user" -> { count, resetAt }
const COOKIE = '__Host-sid';                                                     // __Host-: Secure, Path=/, no Domain (VERIFY on plain http)

const readBody = (req) => new Promise((ok) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => ok(b)); });
const json = (res, code, obj, headers = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', ...headers }); res.end(JSON.stringify(obj)); };
const sidOf = (req) => (req.headers.cookie || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);

function createServer() {
  return http.createServer(async (req, res) => {
    if (req.method === 'POST' && req.url === '/login') {
      let body; try { body = JSON.parse(await readBody(req)); } catch { return json(res, 400, { error: 'bad request' }); }
      const key = `${req.socket.remoteAddress}:${String(body.user).toLowerCase()}`;
      const a = attempts.get(key) || { count: 0, resetAt: Date.now() + 60_000 };
      if (Date.now() > a.resetAt) { a.count = 0; a.resetAt = Date.now() + 60_000; }
      if (a.count >= 5) return json(res, 429, { error: 'too many attempts' }, { 'Retry-After': String(Math.ceil((a.resetAt - Date.now()) / 1000)) });
      attempts.set(key, a);

      const stored = users[body.user];
      const given = crypto.scryptSync(String(body.password), salt, 32);           // hash even for unknown users: same timing
      const ok = stored && crypto.timingSafeEqual(stored, given);
      if (!ok) { a.count += 1; return json(res, 401, { error: 'Invalid user or password' }); }   // one message for both cases

      a.count = 0;
      const sid = crypto.randomBytes(32).toString('base64url');                  // brand-new id at login: no session fixation
      sessions.set(sid, { user: body.user, created: Date.now() });
      return json(res, 200, { ok: true }, { 'Set-Cookie': `${COOKIE}=${sid}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=3600` });
    }
    if (req.url === '/me') {
      const s = sessions.get(sidOf(req));
      return s ? json(res, 200, { user: s.user }) : json(res, 401, { error: 'not signed in' });
    }
    if (req.method === 'POST' && req.url === '/logout') {
      sessions.delete(sidOf(req));                                               // destroy it on the SERVER, not only in the browser
      return json(res, 200, { ok: true }, { 'Set-Cookie': `${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0` });
    }
    json(res, 404, { error: 'not found' });
  });
}
module.exports = { createServer };

if (require.main === module) {
  const server = createServer().listen(0, '127.0.0.1', async () => {
    const base = `http://127.0.0.1:${server.address().port}`;
    const post = (path, body, cookie) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) }, body: JSON.stringify(body) });
    const bad = await post('/login', { user: 'asha', password: 'wrong' });
    console.log('wrong password   ->', bad.status, await bad.json());
    const unknown = await post('/login', { user: 'nobody', password: 'x' });
    console.log('unknown user     ->', unknown.status, await unknown.json(), '(same message)');
    const good = await post('/login', { user: 'asha', password: 'correct horse battery' });
    const setCookie = good.headers.get('set-cookie');
    console.log('login            ->', good.status, '| cookie flags:', setCookie.split('; ').slice(1).join('; '));
    const cookie = setCookie.split(';')[0];
    console.log('GET /me          ->', (await fetch(`${base}/me`, { headers: { Cookie: cookie } })).status);
    await post('/logout', {}, cookie);
    console.log('GET /me, old sid ->', (await fetch(`${base}/me`, { headers: { Cookie: cookie } })).status, '(server forgot the session)');
    let last; for (let i = 0; i < 6; i += 1) last = await post('/login', { user: 'asha', password: 'wrong' });
    console.log('after 6 failures ->', last.status, 'Retry-After:', last.headers.get('retry-after'));
    server.close();
  });
}
