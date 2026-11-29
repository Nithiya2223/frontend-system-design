# Sources

Facts were checked against the sources below. Text, code and diagrams are original. Sources are listed for verification, not copied.

## Chapter 1: Networking

| Claim in the chapter | Source | Status |
| --- | --- | --- |
| Chromium caps `Access-Control-Max-Age` at 2 hours (since v76); Firefox at 24 hours | MDN, "Access-Control-Max-Age" (developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Access-Control-Max-Age) | Seen in search results on 2026-11-18. The page itself could not be fetched (HTTP 403). |
| gRPC-Web supports unary and server-streaming calls; client and bidirectional streaming are not supported in browsers | grpc.io blog "Can gRPC replace REST and WebSockets..." (grpc.io/blog/postman-grpcweb) and the grpc-web README (github.com/grpc/grpc-web) | Seen in search results. Pages not fetched. |
| Browsers allow about 6 SSE/HTTP/1.1 connections per domain; HTTP/2 negotiates streams (default 100) | MDN, "EventSource" (developer.mozilla.org/en-US/docs/Web/API/EventSource) | Seen in search results. Page not fetched. |
| gRPC final status travels in HTTP/2 trailers, which browser APIs do not expose | Search results citing the gRPC-Web protocol (kreya.app, oneuptime.com) | Secondary sources. VERIFY against the gRPC protocol spec (github.com/grpc/grpc/blob/master/doc/PROTOCOL-HTTP2.md). |
| HTTP semantics, caching, HTTP/3, QUIC, WebSocket definitions | RFC 9110, RFC 9111, RFC 9114, RFC 9000, RFC 6455 (rfc-editor.org) | Written from established knowledge. Links not fetched (HTTP 403). VERIFY section numbers before quoting. |
| TLS 1.3 handshake takes 1 RTT after TCP; TLS 1.2 takes 2 | RFC 8446 (TLS 1.3) | From established knowledge. Not re-checked online. |
| GraphQL operation types, N+1 and DataLoader batching | graphql.org/learn | From established knowledge. Not re-checked online. |

| Forbidden request header names (including the `Proxy-` and `Sec-` prefixes) | Fetch Standard (fetch.spec.whatwg.org), MDN glossary "Forbidden request header" | Seen in search results on 2026-11-18. Pages not fetched. |
| CORS-safelisted request headers (Accept, Accept-Language, Content-Language, Content-Type with limits, Range with limits; values up to 128 bytes) and the CORS-safelisted response headers | Fetch Standard, MDN glossary "CORS-safelisted request header" | Request side seen in search results. The list of response headers is from established knowledge. VERIFY the exact Range rule. |
| RateLimit headers are an IETF draft (draft-ietf-httpapi-ratelimit-headers-11, expiring 2026-11-24). Earlier drafts used RateLimit-Limit, -Remaining and -Reset. The current draft defines RateLimit and RateLimit-Policy. | datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers | Seen in search results. Still a draft, so VERIFY before relying on it. |
| `Partitioned` cookies (CHIPS): supported in Chrome, Edge, Firefox, and Safari from 26.2 | cookiestatus.com, MDN "Partitioned cookies" | Secondary source. VERIFY. |
| WebSocket accept key: SHA-1 of the key plus the fixed GUID, Base64. The sample key `dGhlIHNhbXBsZSBub25jZQ==` gives `s3pPLMBiTxaQ9kYGzzhZRbK+xOo=` | RFC 6455 | Computed and confirmed with Node.js on 2026-11-18. |
| Header names and meanings for Forwarded (RFC 7239), Alt-Svc (RFC 7838), HSTS (RFC 6797), Referrer-Policy, CSP, COOP/COEP/CORP, Permissions-Policy | RFCs and W3C specifications | From established knowledge. Not re-checked online. VERIFY directive lists before quoting. |

## Items marked VERIFY in the chapter text
- Support for `zstd` as a Content-Encoding; Chromium's 400-day cookie lifetime cap; `SameSite=Lax` as the default in browsers other than Chromium.
- Whether `User-Agent` can be set from `fetch` in each browser, and how far User-Agent reduction has gone.
- `report-uri` versus `report-to` for CSP reporting; `Cross-Origin-Embedder-Policy: credentialless` support; Permissions-Policy feature names.
- HSTS preload requirements (hstspreload.org).
- Whether `no-store` pages are excluded from the back and forward cache.
- Header names that CDNs add (`x-cache`, `cf-cache-status`) differ per provider.
- Streaming request bodies with `fetch` have partial browser support.
- Whether to recommend browser-friendly alternatives to gRPC-Web (for example the Connect protocol) depends on current support.
- The 6-connection limit per host is browser-specific and may change.

## Code verification (2026-11-18, Node 22, sandbox without network)
- Executed successfully: fetch-headers, read-headers, express-headers (demo mode), latency-math, encapsulation, tcp-udp, dns-lookup, raw-http, fetch-timeout, retry-backoff, polling, rest-pagination, rest-idempotency, graphql-query, url-parse, tcp-connect-time, compression-demo, dedupe-debounce, api-client, bff.
- Syntax-checked only (need `npm install` for express or ws, or run in a browser): sse-server, sse-client, ws-server, ws-client, express-cache, express-cors, perf-timing.
