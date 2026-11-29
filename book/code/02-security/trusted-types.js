// trusted-types.js (browser): turn DOM XSS sinks into errors unless the string came from a policy you wrote.
// 1. Send this header:   Content-Security-Policy: require-trusted-types-for 'script'; trusted-types app-html dompurify
// 2. Create a policy; the ONLY place that turns a string into trusted HTML.
let policy;
if (window.trustedTypes) {
  policy = window.trustedTypes.createPolicy('app-html', {
    createHTML: (input) => DOMPurify.sanitize(input, { RETURN_TRUSTED_TYPE: false }),   // sanitize inside the policy
  });
}
const el = document.querySelector('#comment');

try { el.innerHTML = '<img src=x onerror=alert(1)>'; }          // a plain string is now rejected with a TypeError
catch (err) { console.log('blocked:', err.name); }

el.innerHTML = policy.createHTML('<b>hello</b><script>alert(1)</script>');   // allowed: it went through the policy
// Browser support: Chrome and Edge 83+, Safari 26+, Firefox 148+ (VERIFY). Older browsers ignore the directive,
// so keep sanitizing and CSP as well.
