// read-headers.js: read response headers with response.headers.get(), and see the CORS visibility rule.
// Run: node read-headers.js     (Node 18 or newer)
const http = require('http');

// Response headers a cross-origin script may always read (the CORS-safelisted response headers).
const SAFELISTED = ['cache-control', 'content-language', 'content-length', 'content-type', 'expires', 'last-modified', 'pragma'];

// What a browser script would see for a CROSS-ORIGIN response: the safelisted headers, plus any header named in
// Access-Control-Expose-Headers. Set-Cookie is never readable. (Node itself ignores CORS and sees everything.)
function visibleToCrossOriginScript(headers) {
  const exposed = (headers.get('access-control-expose-headers') || '').split(',').map((h) => h.trim().toLowerCase());
  return [...headers.keys()]
    .filter((name) => name !== 'set-cookie' && (SAFELISTED.includes(name) || exposed.includes(name)))
    .map((name) => `${name}: ${headers.get(name)}`);
}

const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'private, max-age=0, must-revalidate');
  res.setHeader('ETag', '"d4e5f6"');
  res.setHeader('X-RateLimit-Remaining', '97');
  res.setHeader('Set-Cookie', 'sid=9f2c1d; Path=/; HttpOnly');
  res.setHeader('Access-Control-Expose-Headers', 'ETag');   // try removing this line: ETag disappears from the second list
  res.end('{}');
});

server.listen(0, '127.0.0.1', async () => {
  const res = await fetch(`http://127.0.0.1:${server.address().port}/`);
  console.log('get() reads one header, case-insensitively:', res.headers.get('ETAG'));
  console.log('has():', res.headers.has('x-ratelimit-remaining'));
  console.log('\nAll headers Node can see (no CORS rules here):');
  res.headers.forEach((value, name) => console.log(`  ${name}: ${value}`));
  console.log('\nHeaders a cross-origin BROWSER script could read:');
  visibleToCrossOriginScript(res.headers).forEach((line) => console.log(`  ${line}`));
  console.log('\nHidden from it: x-ratelimit-remaining (not exposed) and set-cookie (never readable).');
  server.close();
});
