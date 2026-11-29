// jwt-demo.js: what a JWT is, and how to verify one safely. HS256 only, built-ins only. Run: node jwt-demo.js
// In production use a maintained library such as "jose" (VERIFY), and keep the checks below.
const crypto = require('crypto');

const enc = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const sign = (data, secret) => crypto.createHmac('sha256', secret).update(data).digest('base64url');
const makeJwt = (payload, secret, header = { alg: 'HS256', typ: 'JWT' }) => {
  const head = `${enc(header)}.${enc(payload)}`;
  return `${head}.${header.alg === 'none' ? '' : sign(head, secret)}`;
};

// A JWT is SIGNED, not encrypted: anybody can read the payload. Never put secrets in it.
const decodeUnverified = (jwt) => JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url'));

function verifyJwt(jwt, secret, { issuer, audience, now = Math.floor(Date.now() / 1000) } = {}) {
  const parts = jwt.split('.');
  if (parts.length !== 3) throw new Error('malformed token');
  const header = JSON.parse(Buffer.from(parts[0], 'base64url'));
  if (header.alg !== 'HS256') throw new Error(`algorithm "${header.alg}" is not allowed`);   // PIN the algorithm. Never trust the header.
  const expected = Buffer.from(sign(`${parts[0]}.${parts[1]}`, secret));
  const actual = Buffer.from(parts[2]);
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) throw new Error('bad signature');
  const claims = decodeUnverified(jwt);
  if (typeof claims.exp !== 'number' || claims.exp <= now) throw new Error('token expired');  // always require an expiry
  if (issuer && claims.iss !== issuer) throw new Error('wrong issuer');
  if (audience && claims.aud !== audience) throw new Error('wrong audience');
  return claims;
}
module.exports = { makeJwt, verifyJwt, decodeUnverified };

if (require.main === module) {
  const secret = crypto.randomBytes(32);
  const now = Math.floor(Date.now() / 1000);
  const good = makeJwt({ sub: '42', iss: 'auth.example.com', aud: 'api', exp: now + 900 }, secret);
  console.log('payload is readable by anyone:', decodeUnverified(good));
  const attempt = (label, fn) => { try { console.log(label.padEnd(26), 'accepted', fn()); } catch (e) { console.log(label.padEnd(26), 'rejected:', e.message); } };
  attempt('valid token', () => verifyJwt(good, secret, { issuer: 'auth.example.com', audience: 'api' }).sub);
  attempt('alg "none" forgery', () => verifyJwt(makeJwt({ sub: '1', exp: now + 900 }, secret, { alg: 'none' }), secret));
  const [h, , s] = good.split('.');
  attempt('tampered payload', () => verifyJwt(`${h}.${enc({ sub: '1', exp: now + 900 })}.${s}`, secret));
  attempt('expired token', () => verifyJwt(makeJwt({ sub: '42', exp: now - 5 }, secret), secret));
  attempt('wrong audience', () => verifyJwt(good, secret, { audience: 'billing' }));
}
