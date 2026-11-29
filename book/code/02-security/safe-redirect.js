// safe-redirect.js: handle a "?next=" parameter without creating an open redirect. Run: node safe-redirect.js
const SITE = 'https://app.example.com';

// INSECURE: for demonstration only. "//evil.com" and "https://evil.com" both pass a naive startsWith("/") or "https" check.
const naive = (next) => (next.startsWith('/') ? next : '/');

// Safe: resolve against our own origin, then compare the ORIGIN. Anything that lands elsewhere falls back to home.
function safeNext(next, fallback = '/') {
  try {
    const target = new URL(String(next), SITE);                 // handles "//host", "/\host", "https:\\host" the way a browser does
    if (target.origin !== SITE) return fallback;                // different scheme, host or port
    return target.pathname + target.search + target.hash;       // return a path only, never the full URL
  } catch { return fallback; }
}
module.exports = { safeNext };

if (require.main === module) {
  for (const next of ['/profile?tab=2', '//evil.com', 'https://evil.com/x', '/\\evil.com', 'javascript:alert(1)', 'https://app.example.com/ok', 'https://app.example.com.evil.com/']) {
    console.log(next.padEnd(36), 'naive ->', naive(next).padEnd(18), 'safe ->', safeNext(next));
  }
}
