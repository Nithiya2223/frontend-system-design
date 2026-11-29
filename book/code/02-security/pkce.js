// pkce.js: create the PKCE code verifier, code challenge and state with the Web Crypto API (browser and Node 20+).
// Run: node pkce.js
const b64url = (bytes) => Buffer.from(bytes).toString('base64url');   // in a browser: btoa(String.fromCharCode(...bytes)) with - _ and no =

const randomString = (byteLength) => b64url(crypto.getRandomValues(new Uint8Array(byteLength)));

async function createPkce() {
  const verifier = randomString(32);                                   // 43 characters from the allowed set; keep it secret, in memory
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: b64url(new Uint8Array(digest)), method: 'S256', state: randomString(16) };
}
module.exports = { createPkce, challengeFor: async (v) => b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)))) };

if (require.main === module) (async () => {
  // Known-answer test from RFC 7636, Appendix B: proves the S256 transform is implemented correctly.
  const vector = { verifier: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk', challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM' };
  const got = await module.exports.challengeFor(vector.verifier);
  console.log('RFC 7636 test vector matches:', got === vector.challenge);

  const { verifier, challenge, method, state } = await createPkce();
  console.log('verifier length:', verifier.length, '| challenge length:', challenge.length);
  // Step 1: the browser sends only the CHALLENGE in the redirect to the authorization server.
  const authorizeUrl = new URL('https://auth.example.com/authorize');
  authorizeUrl.search = new URLSearchParams({
    response_type: 'code', client_id: 'my-spa', redirect_uri: 'https://app.example.com/callback',
    scope: 'openid profile', code_challenge: challenge, code_challenge_method: method, state,
  });
  console.log(authorizeUrl.href);
  // Step 2 (later): the browser sends the VERIFIER with the code to the token endpoint. A stolen code is useless without it.
})();
