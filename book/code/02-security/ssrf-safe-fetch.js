// ssrf-safe-fetch.js: fetch a user-supplied URL without letting it reach your internal network.
// Defences, in order: allowed scheme, allowlisted host, resolved address checked, redirects off, timeout, size cap.
// Run: node ssrf-safe-fetch.js
const dns = require('dns');
const http = require('http');
const https = require('https');
const net = require('net');

// Address ranges a server must never contact on a user's behalf.
const blocked = new net.BlockList();
[['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],   // 169.254.169.254 = cloud metadata
 ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]]
  .forEach(([a, p]) => blocked.addSubnet(a, p, 'ipv4'));
[['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]].forEach(([a, p]) => blocked.addSubnet(a, p, 'ipv6'));

function isBlockedAddress(ip) {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);                 // ::ffff:127.0.0.1 is just IPv4 in disguise
  if (mapped) return isBlockedAddress(mapped[1]);
  const family = net.isIP(ip);
  return family === 0 ? true : blocked.check(ip, family === 4 ? 'ipv4' : 'ipv6');   // not an IP at all: refuse
}

// A custom lookup runs at CONNECT time, so a hostname that resolves to a public address when you check it and to
// 127.0.0.1 when you connect (DNS rebinding) is still caught.
const guardedLookup = (resolver = dns.lookup) => (host, options, cb) => {
  resolver(host, { ...options, all: false }, (err, address, family) => {
    if (err) return cb(err);
    if (isBlockedAddress(address)) return cb(new Error(`blocked address ${address} for ${host}`));
    cb(null, address, family);
  });
};

function assertAllowedUrl(raw, allowHosts) {
  const url = new URL(raw);                                                  // also normalises 2130706433 and 0x7f.1 to 127.0.0.1
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error(`scheme ${url.protocol} not allowed`);
  if (url.username || url.password) throw new Error('credentials in URL not allowed');
  if (net.isIP(url.hostname.replace(/^\[|\]$/g, '')) && isBlockedAddress(url.hostname.replace(/^\[|\]$/g, ''))) throw new Error('internal address');
  if (!allowHosts.includes(url.hostname)) throw new Error(`host ${url.hostname} is not on the allowlist`);   // allowlist beats denylist
  return url;
}

function safeGet(raw, { allowHosts, resolver, timeoutMs = 3000, maxBytes = 1_000_000 }) {
  return new Promise((resolve, reject) => {
    let url; try { url = assertAllowedUrl(raw, allowHosts); } catch (e) { return reject(e); }
    const lib = url.protocol === 'https:' ? https : http;
    const req = lib.get(url, { lookup: guardedLookup(resolver), timeout: timeoutMs }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400) { res.resume(); return reject(new Error('redirects are not followed')); }   // each hop would need the same checks
      let size = 0; const chunks = [];
      res.on('data', (c) => { size += c.length; if (size > maxBytes) req.destroy(new Error('response too large')); else chunks.push(c); });
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}
module.exports = { isBlockedAddress, assertAllowedUrl, safeGet };

if (require.main === module) (async () => {
  for (const ip of ['8.8.8.8', '127.0.0.1', '10.1.2.3', '169.254.169.254', '::1', '::ffff:127.0.0.1', 'fd00::1', '172.32.0.1']) {
    console.log('address', ip.padEnd(18), isBlockedAddress(ip) ? 'BLOCKED' : 'allowed');
  }
  const allow = ['images.example.com'];
  const urls = ['https://images.example.com/a.png', 'http://169.254.169.254/latest/meta-data/', 'http://2130706433/', 'file:///etc/passwd',
                'http://localhost:6379/', 'https://user:pw@images.example.com/', 'https://images.example.com.evil.example/'];
  for (const u of urls) { try { assertAllowedUrl(u, allow); console.log('url  ', u.padEnd(46), 'allowed'); } catch (e) { console.log('url  ', u.padEnd(46), 'REFUSED:', e.message); } }
  // DNS rebinding: an allowlisted name whose DNS answer is an internal address is refused at connect time.
  const rebinding = (host, opts, cb) => cb(null, '10.0.0.5', 4);
  try { await safeGet('http://images.example.com/', { allowHosts: allow, resolver: rebinding }); } catch (e) { console.log('rebinding:', e.message); }
})();
