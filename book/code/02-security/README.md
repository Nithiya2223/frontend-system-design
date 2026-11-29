# Chapter 2 code: Security

Node 20 or newer. Run from this folder. Almost every file uses only Node built-ins, so nothing needs installing.

**Vulnerable examples are for local learning only.** Every one is labelled `INSECURE: for demonstration only`, and the fixed version sits right beside it. The demo app binds to `127.0.0.1` only. Never deploy any of it.

## The demo app (insecure and safe, side by side)

```bash
node demo-app/server.js      # http://127.0.0.1:4000/   XSS, CSRF and CORS, each with an insecure and a safe route
node demo-app/selftest.js    # starts its own server and proves: each insecure route is exploitable, each safe route holds
```

## Run with Node only

| File | Run | What it shows |
| --- | --- | --- |
| `same-origin.js` | `node same-origin.js` | Same origin versus same site |
| `encode-output.js` | `node encode-output.js` | Output encoding per context, safe URLs, insecure versus safe rendering |
| `csp-nonce-server.js` | `node csp-nonce-server.js` | A strict CSP with a fresh nonce on every response |
| `schema-validate.js` | `node schema-validate.js` | One schema shared by client and server, plus the `__proto__` trap |
| `upload-check.js` | `node upload-check.js` | Size, extension, content sniffing and a generated file name |
| `csrf-token.js` | `node csrf-token.js` | Synchronizer token and signed double-submit token |
| `cors-config.js` | `node cors-config.js` | An insecure and a safe CORS configuration |
| `postmessage-handler.js` | `node postmessage-handler.js` | The origin check of a safe `message` handler |
| `pkce.js` | `node pkce.js` | PKCE verifier and challenge, checked against the RFC 7636 test vector |
| `jwt-demo.js` | `node jwt-demo.js` | JWT verification, with `alg: none`, tampering, expiry and audience attacks |
| `refresh-rotation.js` | `node refresh-rotation.js` | Refresh token rotation and reuse detection |
| `login-cookie.js` | `node login-cookie.js` | Login with an HttpOnly cookie session, a generic error, rate limiting, logout |
| `safe-redirect.js` | `node safe-redirect.js` | Open redirect prevention for a `?next=` parameter |
| `prototype-pollution.js` | `node prototype-pollution.js` | A vulnerable merge, and three fixes |
| `sri-hash.js` | `node sri-hash.js` | Create and check a Subresource Integrity value |
| `ssrf-safe-fetch.js` | `node ssrf-safe-fetch.js` | Blocked address ranges, an allowlist, and a DNS rebinding test |
| `eval-vs-safe.js` | `node eval-vs-safe.js` | `eval` on user input, and a safe expression parser |
| `safe-path-and-exec.js` | `node safe-path-and-exec.js` | Path traversal and command injection, with fixes |
| `consent-gate.js` | `node consent-gate.js` | Load optional scripts only after consent |
| `scan-secrets.js` | `node scan-secrets.js [build-folder]` | Find secrets and source maps left in front-end build output |
| `permissions-policy.js` | `node permissions-policy.js` | Build a Permissions-Policy header |
| `check-headers.js` | `node check-headers.js [url]` | Report which security headers a URL sends |

## Needs `npm install` (Express, Helmet, DOMPurify) or a browser

```bash
npm install
node helmet-setup.js         # http://localhost:3004   Helmet plus a nonce-based CSP
node csrf-express.js         # port 3005               the CSRF token idea in Express
```

- `dom-xss.js`, `trusted-types.js` and `dompurify-usage.mjs` run in a browser page (bundle `dompurify` for the last two).
- `iframe-sandbox.html` is a snippet to open in a browser.
- `dependabot.yml`, `renovate.json` and `ci-hardening.yml` are example configuration files, not programs. Check every version and option against current documentation (VERIFY) before using them.
