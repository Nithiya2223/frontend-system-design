// dompurify-usage.mjs (browser, bundler): when you MUST render user-supplied HTML (a rich-text comment, an email body).
// npm install dompurify      (VERIFY the current API and version before you rely on this)
import DOMPurify from 'dompurify';

const dirty = '<p onclick="steal()">Hi <b>there</b></p><script>alert(1)</script><a href="javascript:alert(2)">x</a>';

// Allowlist what you need. Everything else is removed. Keep the allowlist small.
const clean = DOMPurify.sanitize(dirty, {
  ALLOWED_TAGS: ['p', 'b', 'i', 'em', 'strong', 'a', 'ul', 'ol', 'li', 'br'],
  ALLOWED_ATTR: ['href'],
});
// -> '<p>Hi <b>there</b></p><a>x</a>'   (script removed, onclick removed, javascript: URL removed)

document.querySelector('#comment').innerHTML = clean;

// Keep sanitizing in ONE module (an Adapter). Components call renderRichText(html) and never touch innerHTML themselves.
export const renderRichText = (html) => DOMPurify.sanitize(html, { ALLOWED_TAGS: ['p', 'b', 'i', 'em', 'strong', 'a', 'ul', 'ol', 'li', 'br'], ALLOWED_ATTR: ['href'] });

// Sanitize at the moment you write to the DOM, with the library's latest version. Sanitizers have had bypasses,
// so keep it updated and keep CSP and Trusted Types as a second layer.
