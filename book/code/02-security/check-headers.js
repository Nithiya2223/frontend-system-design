// check-headers.js: a quick report of which security headers a URL sends. Run: node check-headers.js https://example.com
// With no argument it checks the demo app's safe route. Use it in CI and after every deploy (VERIFY results in browser devtools too).
const wanted = [
  ['Strict-Transport-Security', /max-age=\d{7,}/, 'HTTPS only (HSTS)'],
  ['Content-Security-Policy', /(script-src|default-src)/, 'limits scripts and connections'],
  ['X-Content-Type-Options', /nosniff/i, 'no MIME sniffing'],
  ['Referrer-Policy', /./, 'limits URL leaks'],
  ['Permissions-Policy', /./, 'switches browser features off'],
  ['Cross-Origin-Opener-Policy', /./, 'isolates the window'],
];
module.exports = { wanted };

if (require.main === module) (async () => {
  let target = process.argv[2];
  let server;
  if (!target) {                                                   // demo: start the safe route locally
    const { createServer } = require('./demo-app/server');
    server = createServer().listen(0, '127.0.0.1');
    await new Promise((r) => server.once('listening', r));
    target = `http://127.0.0.1:${server.address().port}/xss/safe?name=x`;
  }
  const res = await fetch(target, { redirect: 'manual' });
  console.log(`${target} -> ${res.status}`);
  for (const [name, pattern, purpose] of wanted) {
    const value = res.headers.get(name);
    console.log(`${value && pattern.test(value) ? 'ok     ' : 'MISSING'} ${name.padEnd(30)} ${purpose}`);
  }
  if (res.headers.get('x-powered-by')) console.log('WARNING X-Powered-By reveals the framework');
  server?.close();
})();
