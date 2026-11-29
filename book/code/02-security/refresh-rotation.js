// refresh-rotation.js: refresh token rotation with reuse detection. In-memory store; use a database in production.
// Run: node refresh-rotation.js
const crypto = require('crypto');

const store = new Map();   // sha256(token) -> { family, userId, used }      (store hashes, like passwords)
const revokedFamilies = new Set();
const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');

function issue(userId, family = crypto.randomUUID()) {
  const token = crypto.randomBytes(32).toString('base64url');
  store.set(hash(token), { family, userId, used: false });
  return token;
}

function rotate(presented) {
  const record = store.get(hash(presented));
  if (!record || revokedFamilies.has(record.family)) throw new Error('invalid refresh token');
  if (record.used) {                                   // an OLD token came back: either the thief or the owner is replaying it
    revokedFamilies.add(record.family);                // revoke the whole chain; the user signs in again
    throw new Error('refresh token reuse detected: session revoked');
  }
  record.used = true;                                  // one use only
  return issue(record.userId, record.family);          // same family, new token (the access token is issued alongside)
}
module.exports = { issue, rotate };

if (require.main === module) {
  const t1 = issue('user-42');
  const t2 = rotate(t1);                               // normal refresh
  const t3 = rotate(t2);                               // normal refresh
  console.log('three tokens, all different:', new Set([t1, t2, t3]).size === 3);
  try { rotate(t1); } catch (e) { console.log('attacker replays the first token ->', e.message); }
  try { rotate(t3); } catch (e) { console.log('the newest token is now dead too  ->', e.message); }
}
