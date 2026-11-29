// encode-output.js: encode untrusted text for the context it lands in. One encoder per context.
// Run: node encode-output.js
const HTML = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const html = (s) => String(s).replace(/[&<>"']/g, (c) => HTML[c]);            // text and quoted attribute values
const jsString = (s) => JSON.stringify(String(s))                              // a string literal inside a script block
  .replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')  // so "</script>" cannot end the block
  .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const urlParam = (s) => encodeURIComponent(String(s));                         // one query-string value
const cssIdent = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, (c) => `\\${c.codePointAt(0).toString(16)} `);

// A whole URL is a different problem: allow only safe schemes, never "javascript:".
function safeUrl(s) {
  try {
    const u = new URL(s);                                    // absolute URL
    return ['http:', 'https:', 'mailto:'].includes(u.protocol) ? u.href : '#';
  } catch {
    return /^\/(?![/\\])/.test(s) ? s : '#';                 // a same-site path such as /docs, but not //evil.com
  }
}

// INSECURE: for demonstration only. String concatenation lets the input become markup.
const renderInsecure = (name) => `<p>Hello ${name}</p>`;
// Fixed: the same template with the right encoder.
const renderSafe = (name) => `<p>Hello ${html(name)}</p>`;

module.exports = { html, jsString, urlParam, cssIdent, safeUrl, renderInsecure, renderSafe };

if (require.main === module) {
  const attack = '<img src=x onerror=alert(document.cookie)>';
  console.log('INSECURE:', renderInsecure(attack));
  console.log('SAFE:    ', renderSafe(attack));
  console.log('attribute:', `<input value="${html('" onfocus="alert(1)')}">`);
  console.log('script   :', `<script>const q = ${jsString('</script><script>alert(1)')};</script>`);
  console.log('url value:', `/search?q=${urlParam('a&b=c')}`);
  for (const u of ['https://example.com/a', 'javascript:alert(1)', '//evil.com', '/docs/intro', 'data:text/html,hi']) {
    console.log('safeUrl  :', u.padEnd(24), '->', safeUrl(u));
  }
}
