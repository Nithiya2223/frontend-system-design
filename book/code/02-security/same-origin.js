// same-origin.js: which URLs are "same origin", and which are only "same site"?
// Run: node same-origin.js
const page = 'https://app.example.com/dashboard';

// Origin = scheme + host + port. The URL class normalises case and default ports for you.
const sameOrigin = (a, b) => new URL(a).origin === new URL(b).origin;

// Site = scheme + registrable domain ("schemeful same-site", which current browsers apply to SameSite cookies, VERIFY).
// Real code needs the Public Suffix List (for example the "tldts" package, VERIFY), because "co.uk" is a suffix.
// This toy version only works for simple names such as example.com.
const site = (u) => `${new URL(u).protocol}//${new URL(u).hostname.split('.').slice(-2).join('.')}`;
const sameSite = (a, b) => site(a) === site(b);

const others = [
  'https://app.example.com/other',  // same origin: only the path differs
  'http://app.example.com/',        // different scheme
  'https://app.example.com:8443/',  // different port
  'https://api.example.com/',       // different host, same site
  'https://example.org/',           // different site
];
for (const url of others) {
  console.log(url.padEnd(32), 'same origin:', String(sameOrigin(page, url)).padEnd(5), ' same site:', sameSite(page, url));
}
// Cross-origin but same-site pairs cannot read each other's responses, yet SameSite cookies still travel between them.
module.exports = { sameOrigin, sameSite };
