// cors-config.js: an INSECURE and a SAFE CORS configuration, as plain functions that work in Express or Node http.
// Run: node cors-config.js

// INSECURE: for demonstration only. It reflects whatever Origin arrives AND allows cookies, so any website on the
// internet can read the logged-in user's data. ("*" with credentials is refused by browsers, so developers "fix"
// it by reflecting the origin, which is worse.)
function unsafeCors(req, res, next) {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);        // reflects anything, including "null"
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  next();
}

// Safe: an exact-match allowlist, a Vary header, the fewest methods and headers that work, and no "null".
const makeSafeCors = (allowedOrigins, { methods = ['GET', 'POST'], headers = ['Content-Type'] } = {}) => {
  const allowed = new Set(allowedOrigins);
  return (req, res, next) => {
    const origin = req.headers.origin;
    res.setHeader('Vary', 'Origin');                             // caches must store one copy per origin
    if (origin && allowed.has(origin)) {                         // exact string match: no endsWith(), no regex on a suffix
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      if (req.method === 'OPTIONS') {                            // the preflight
        res.setHeader('Access-Control-Allow-Methods', methods.join(', '));
        res.setHeader('Access-Control-Allow-Headers', headers.join(', '));
        res.setHeader('Access-Control-Max-Age', '600');
        res.statusCode = 204;
        return res.end();
      }
    }
    next();                                                      // other origins: no CORS headers, so the browser blocks the read
  };
};
module.exports = { unsafeCors, makeSafeCors };

if (require.main === module) {
  const probe = (mw, origin) => {
    const headers = {};
    mw({ method: 'GET', headers: { origin } }, { setHeader: (k, v) => { headers[k] = v; } }, () => {});
    return headers['Access-Control-Allow-Origin'] || '(none)';
  };
  const safe = makeSafeCors(['https://app.example.com']);
  for (const origin of ['https://app.example.com', 'https://evil.example', 'null', 'https://app.example.com.evil.example']) {
    console.log(origin.padEnd(40), 'unsafe ->', probe(unsafeCors, origin).padEnd(40), 'safe ->', probe(safe, origin));
  }
  // Subdomain trap: endsWith('example.com') would also accept "https://evilexample.com".
  console.log('endsWith trap:', 'https://evilexample.com'.endsWith('example.com'));
}
