// demo-app/selftest.js: proves the insecure routes can be attacked and the safe routes hold. Run: node demo-app/selftest.js
const http = require('http');
const { createServer, balances } = require('./server');

// A raw request, so we can set Origin and Cookie the way a victim's browser (or an attacker's page) would.
const call = (port, method, path, headers = {}) => new Promise((resolve, reject) => {
  const req = http.request({ host: '127.0.0.1', port, method, path, headers }, (res) => {
    let body = ''; res.on('data', (c) => (body += c)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
  });
  req.on('error', reject); req.end();
});

let failures = 0;
const check = (label, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`); if (!ok) failures += 1; };

const server = createServer().listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  const login = await call(port, 'GET', '/login');
  const jar = Object.fromEntries(login.headers['set-cookie'].map((c) => c.split(';')[0].split('=')));
  const token = JSON.parse(login.body).csrfToken;
  const victimCookies = `sid_insecure=${jar.sid_insecure}; sid_safe=${jar.sid_safe}`;
  const evil = { Origin: 'http://evil.example', Cookie: victimCookies };       // a forged cross-site request with the victim's cookies

  // XSS
  const attack = encodeURIComponent('<script>alert(1)</script>');
  check('XSS insecure: payload is reflected as live markup', (await call(port, 'GET', `/xss/insecure?name=${attack}`)).body.includes('<script>alert(1)</script>'));
  const safeXss = await call(port, 'GET', `/xss/safe?name=${attack}`);
  check('XSS safe: payload is encoded', safeXss.body.includes('&lt;script&gt;') && !safeXss.body.includes('<script>alert'));
  check('XSS safe: CSP header present', /script-src 'self'/.test(safeXss.headers['content-security-policy']));

  // CSRF
  await call(port, 'POST', '/csrf/insecure/transfer', evil);
  check('CSRF insecure: forged request spent money', balances.insecure === 900);
  const forged = await call(port, 'POST', '/csrf/safe/transfer', evil);
  check('CSRF safe: forged request rejected (bad origin)', forged.status === 403 && balances.safe === 1000);
  const noToken = await call(port, 'POST', '/csrf/safe/transfer', { Cookie: victimCookies });
  check('CSRF safe: request without the token rejected', noToken.status === 403 && balances.safe === 1000);
  const real = await call(port, 'POST', '/csrf/safe/transfer', { Origin: 'http://127.0.0.1:4000', Cookie: victimCookies, 'X-CSRF-Token': token });
  check('CSRF safe: genuine request with token accepted', real.status === 200 && balances.safe === 900);
  check('Cookie flags: safe cookie is HttpOnly and SameSite=Lax', /HttpOnly/.test(login.headers['set-cookie'][1]) && /SameSite=Lax/.test(login.headers['set-cookie'][1]));

  // CORS
  const bad = await call(port, 'GET', '/cors/insecure/profile', { Origin: 'http://evil.example', Cookie: victimCookies });
  check('CORS insecure: evil origin is allowed to read, with credentials', bad.headers['access-control-allow-origin'] === 'http://evil.example' && bad.headers['access-control-allow-credentials'] === 'true');
  const nul = await call(port, 'GET', '/cors/insecure/profile', { Origin: 'null' });
  check('CORS insecure: "null" origin is also allowed', nul.headers['access-control-allow-origin'] === 'null');
  const ok = await call(port, 'GET', '/cors/safe/profile', { Origin: 'http://127.0.0.1:4000' });
  check('CORS safe: the real frontend is allowed, with Vary: Origin', ok.headers['access-control-allow-origin'] === 'http://127.0.0.1:4000' && /Origin/.test(ok.headers.vary));
  const no = await call(port, 'GET', '/cors/safe/profile', { Origin: 'http://evil.example' });
  check('CORS safe: evil origin gets no CORS headers', !no.headers['access-control-allow-origin']);

  console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) FAILED.`);
  server.close();
  process.exitCode = failures ? 1 : 0;
});
