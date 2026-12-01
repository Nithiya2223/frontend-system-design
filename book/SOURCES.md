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

## Chapter 2: Security

Diagrams: every figure is original (Mermaid or a styled table). No diagram from the web was embedded, so there are **no reused diagrams and no credit lines**. Web diagrams were not copied, and no screenshots of videos or slides were used.

| Claim in the chapter | Source | Status |
| --- | --- | --- |
| OWASP Top 10:2025 is the current edition. Categories A01 Broken Access Control, A02 Security Misconfiguration, A03 Software Supply Chain Failures (new), A04 Cryptographic Failures, A05 Injection, A06 Insecure Design, A07 Authentication Failures, A08 Software or Data Integrity Failures, A09 Security Logging and Alerting Failures, A10 Mishandling of Exceptional Conditions (new). SSRF is folded into A01. | owasp.org/Top10/2025/ | Category names seen in search results (several secondary sites agree). Page itself not fetched. VERIFY the edition before an interview. |
| Trusted Types support: Chromium 83+, Safari 26+, Firefox 148+ (Baseline since February 2026) | Search results (uriports.com, dev.to, MDN compatibility data discussion) | Secondary sources. VERIFY on MDN or caniuse. |
| India DPDP Rules notified 13 November 2025. Phase 1 on notification, consent-manager provisions after 12 months (13 November 2026), most substantive obligations after 18 months (about 13 May 2027). | Search results (several law-firm notes, a Lok Sabha answer dated 12.08.2026) | Secondary sources. Legal detail, so VERIFY with counsel. Not legal advice. |
| PCI DSS 4.0.1 requirement 6.4.3 (payment page scripts authorised, integrity-assured, inventoried and justified) and 11.6.1 (detect tampering of scripts and security-impacting HTTP headers) | Search results (PCI SSC guidance referenced by several vendors) | Secondary sources. VERIFY the exact wording with the PCI SSC documents. |
| csurf is archived and unmaintained. Alternatives named: csrf-csrf (signed double submit) and csrf-sync (synchronizer token). | Search results (GitHub project pages, OWASP CSRF cheat sheet) | Seen in search results. VERIFY current versions before use. |
| PKCE: S256 challenge is the Base64URL SHA-256 of the verifier. Test vector verifier dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk gives challenge E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM. | RFC 7636, Appendix B | Reproduced from memory and **confirmed by running pkce.js** (the output matches). |
| Implicit flow discouraged, authorization code with PKCE recommended for browser apps | OAuth 2.0 Security Best Current Practice (RFC 9700), OAuth 2.1 draft | From established knowledge. Not fetched. VERIFY the status of OAuth 2.1. |
| JWT verification rules (pin algorithm, check exp, iss, aud) | RFC 8725 (JWT Best Current Practices) | From established knowledge. Not fetched. |
| Node.js `vm` module is not a security mechanism | Node.js documentation for the vm module | From established knowledge. Not fetched. |
| Cloud metadata endpoint 169.254.169.254, and a token-based metadata service (AWS IMDSv2) | Cloud provider documentation | From established knowledge. VERIFY per provider. |
| Cookie `Partitioned` support, Global Privacy Control duties under CCPA and CPRA, HSTS preload requirements, shorter certificate lifetimes | Various | From established knowledge, marked VERIFY in the text. |

### Items marked VERIFY in Chapter 2
Browser support (Trusted Types, Partitioned cookies, auto-upgrade of passive mixed content), the current OWASP edition, CSP `report-to` support, the latest npm provenance commands, GitHub Actions versions, every legal detail (GDPR, CCPA and CPRA, DPDP dates and duties, PCI DSS requirement text, HIPAA), Public Suffix List library names, and header scanner availability.

### Code verification for Chapter 2 (Node 22, sandbox without network)
- Executed successfully: same-origin, encode-output, csp-nonce-server, schema-validate, upload-check, csrf-token, cors-config, postmessage-handler, pkce, jwt-demo, refresh-rotation, login-cookie, safe-redirect, prototype-pollution, sri-hash, ssrf-safe-fetch, eval-vs-safe, safe-path-and-exec, consent-gate, permissions-policy, scan-secrets, check-headers, and demo-app/selftest.js (12 attack-and-defense checks, all passing).
- Syntax-checked only (need a browser or `npm install`): dom-xss, trusted-types, dompurify-usage, helmet-setup, csrf-express, iframe-sandbox.html. Configuration examples (dependabot.yml, renovate.json, ci-hardening.yml) were not run.
- Inline snippets in the chapter text (React, Angular, Zod, node-postgres, `tls.connect`, `ws` verifyClient, `window.open`) were not run.

## Chapter 3: Performance

All prose, code and diagrams are original. Facts below were read from the pages listed (search snippets or pages opened in the sandbox on 2026-11-18). Content was paraphrased. Figures from case studies are self-reported by the companies and mostly correlational.

### Facts and where they come from
| Fact in the chapter | Source (VERIFY before quoting in writing) |
|---|---|
| Core Web Vitals thresholds (LCP 2.5 s / 4 s, INP 200 / 500 ms, CLS 0.1 / 0.25, p75, mobile and desktop apart) | web.dev/articles/vitals and the per-metric pages |
| INP replaced FID as a Core Web Vital on 12 March 2024; Chrome tooling FID support ended after 9 September 2024 | web.dev announcements on INP |
| FCP 1.8 / 3.0 s, TTFB 0.8 / 1.8 s | web.dev metric pages |
| TBT 200 / 600 ms, Speed Index 3.4 / 5.8 s, TTI 3.8 / 7.3 s, Lighthouse weights (TBT 30, LCP 25, CLS 25, FCP 10, SI 10) | Lighthouse scoring documentation, mobile. Marked VERIFY in the text. Weights change between versions |
| Vodafone: 31% better LCP, 8% more sales, A/B test | web.dev/case-studies/vodafone |
| Rakuten 24: A/B test, +53.37% revenue per visitor, +33.13% conversion | web.dev/case-studies/rakuten |
| redBus: INP work, about 7% more sales | web.dev/case-studies/redbus-inp |
| "Milliseconds Make Millions" (Deloitte and Google): 0.1 s faster mobile, retail conversion +8.4%, AOV +9.2%, travel +10.1% | web.dev/case-studies/milliseconds-make-millions. Correlational |
| Pinterest 2015 experiment (60% faster mobile landing page, 40% more mobile signups) | Pinterest Engineering blog, "Driving user growth with performance improvements". The SEO-traffic figure is second-hand and is hedged in the text |
| The old "100 ms = 1% of revenue" claim | Flagged as unverified in the text, not relied on |

### Concept credits for redrawn diagrams
Every diagram was drawn again from scratch (Mermaid, inline SVG or a table). No image was copied or embedded. License status of the original figures was not checked, so none are reused. Each credit line in the chapter names the source of the idea.

| Figure (chapter 3) | Idea taken from |
|---|---|
| Critical rendering path, load timeline, CWV thresholds, INP anatomy | web.dev Web Vitals and critical rendering path articles, Lighthouse docs |
| Waterfall and flame chart reading | Chrome DevTools documentation (Network and Performance panels) |
| Resource hint comparison | MDN and web.dev preload and preconnect guidance |
| Service worker lifecycle and strategies | web.dev and MDN service worker guides, Workbox documentation |
| CSR, SSR, streaming, islands, rendering timeline | patterns.dev, web.dev "Rendering on the Web", Astro documentation |
| Rendering pipeline | web.dev rendering performance guidance |
| Windowing | patterns.dev, react-window and Angular CDK documentation |

### Items marked VERIFY in Chapter 3
Lab metric thresholds and Lighthouse weights; Workbox API; 103 Early Hints and HTTP/3 adoption; Speculation Rules (Chromium only); `navigator.connection`; `scheduler.yield`, `requestIdleCallback`, `content-visibility`; `performance.measureUserAgentSpecificMemory`; Angular hydration, `@defer` and incremental hydration by version; resumability maturity; crawler behaviour for CSR and streamed pages; web-vitals library API (v5); all external reading links.

### Code verification for Chapter 3 (Node 22, Playwright with Chromium, sandbox without network)
Ran and produced the numbers quoted: critical-path, impact-calculator, p75-thresholds, rum-collector, bundle-budget, observe-vitals, text-waterfall, compression-js-css, code-splitting, script-loading, image-formats, lazy-images, layout-shift, cache-policies, swr-cache, sw-strategies, h2-multiplexing, resource-hints, parallel-requests, rendering-patterns, layout-thrashing, compositor-animation, debounce-throttle, virtual-list, worker-offload, memory-leak, metric-triage. Delays are simulated on localhost, so absolute numbers are small and only direction and ratios carry over.
Syntax-checked only: service-worker-offline.js, network-aware.js, web-vitals-client.js (needs `npm install`), lighthouserc.json.

## Chapter 4: Database and Caching

All prose, code and diagrams are original. Facts below were read from the pages listed (search results on 2026-11-18). Content was paraphrased.

### Facts and where they come from
| Fact in the chapter | Source (VERIFY before quoting in writing) |
|---|---|
| `localStorage` about 5 MB of strings, synchronous, not available in workers | web.dev "Storage for the web" |
| Chrome lets an origin use a large share of disk (reported as 60%); Safari origin quota up to 60% of disk for browser apps | web.dev "Storage for the web"; webkit.org "Updates to Storage Policy". The chapter says "a share of free disk" and marks per-browser numbers VERIFY |
| Quota and eviction model (best-effort vs persistent, `persist()`, `estimate()`) | MDN "Storage quotas and eviction criteria"; developer.chrome.com storage buckets article |
| Chrome caps cookie lifetime at 400 days | developer.chrome.com "Cookie Expires and Max-Age attributes now have upper limit" |
| About 4096 bytes per cookie (name plus value) | RFC 6265bis draft (minimum capability). Browsers differ, marked VERIFY |
| Heuristic freshness: about 10% of the age since `Last-Modified` | RFC 9111 (HTTP Caching) |
| TanStack Query defaults (`staleTime` 0, `gcTime` 5 minutes, `cacheTime` renamed in v5) | TanStack Query docs "Important Defaults". Marked VERIFY |
| Third-party cookie status per browser | Not researched in depth. Marked VERIFY in the text |

### Concept credits for redrawn diagrams
Every diagram was drawn again from scratch (Mermaid or a table). No image was copied or embedded. License status of the originals was not checked.

| Figure (chapter 4) | Idea taken from |
|---|---|
| Caching stack, HTTP cache decision flow | MDN "HTTP caching", web.dev HTTP cache articles |
| IndexedDB structure | MDN "Using IndexedDB" |
| Quota and eviction flow | MDN "Storage quotas and eviction criteria", web.dev "Storage for the web" |
| Service worker lifecycle events | web.dev and MDN service worker guides |
| Caching strategies table | Workbox documentation, web.dev offline cookbook |
| Query lifecycle (fresh, stale, inactive, collected) | TanStack Query documentation |
| Normalized state shape | Redux documentation "Normalizing State Shape" |
| Unidirectional data flow | Redux documentation "Redux Fundamentals" |

### Items marked VERIFY in Chapter 4
Browser quotas and eviction rules; cookie size and count limits; third-party cookie plans; reload behaviour per browser; library defaults and option names (TanStack Query, SWR, Workbox 7, Dexie, `idb`, Angular signals); Cookie Store API; Background Sync; Safari and Firefox clearing of script-writable storage; all external links.

### Code verification for Chapter 4 (Node 22, Playwright with Chromium, sandbox without network)
Ran and produced the numbers quoted: cache-algorithms, cache-patterns, relational-vs-document, safe-storage, normalize, etag-validation, mini-cdn, query-cache, optimistic-update, cache-keys, store, persist-store, url-state, layered-store, chat-cache, cookie-session, local-storage, session-storage, cookies, indexeddb (with mini-idb), offline-outbox, storage-quota, cache-api, sw-update-flow.
Syntax-checked only: sw-offline-fallback.js, workbox-sw.js, workbox-build.config.js, idb-and-dexie.js.
Not parsed or run (no JSX or TypeScript tooling and no npm): react-query-example.jsx, state-examples.jsx, signal-store.ts.

## Chapter 5: Logging and Monitoring

All prose, code and diagrams are original. Facts below describe public standards and documentation. Product details (features, prices, option names) change often and are marked VERIFY in the text. Several vendor pages were not opened from the sandbox.

### Facts and where they come from
| Fact in the chapter | Source (VERIFY before quoting in writing) |
|---|---|
| Alert on symptoms, not causes. SLI, SLO, SLA and error budget definitions | Google SRE book, "Monitoring Distributed Systems" and "Service Level Objectives" |
| Multi-window burn-rate alerts (14.4x over 1 h and 5 min, 6x over 6 h and 30 min) | Google SRE Workbook, "Alerting on SLOs" |
| Blameless post-mortem structure | Google SRE book, "Postmortem Culture: Learning from Failure" |
| `traceparent` header: version, trace id, parent span id, flags | W3C Trace Context specification |
| Logs, metrics, traces, resources, collector, OTLP | OpenTelemetry documentation |
| `sendBeacon` and `fetch` keepalive survive page unload. `unload` is unreliable. Shared keepalive size limit of about 64 KB | MDN (Navigator.sendBeacon, Page Visibility API), web.dev. The limit is marked VERIFY |
| Cross-origin scripts report only "Script error." without `crossorigin` and CORS | MDN (`Window.error` event, CORS settings attributes) |
| Source map format (version 3, VLQ mappings, `sourcesContent`) and Node's `SourceMap` reader | Source map specification, Node.js `module.SourceMap` documentation |
| Tool comparison (Sentry, Datadog RUM, New Relic, LogRocket, Grafana and Prometheus, ELK, Google Analytics) | General knowledge of each product's focus. Features and pricing not checked against live pages. Marked VERIFY |

### Concept credits for redrawn diagrams
Every diagram was drawn again from scratch (Mermaid or a table). No image was copied or embedded. License status of the originals was not checked.

| Figure (chapter 5) | Idea taken from |
|---|---|
| Observability loop | Google SRE book (monitoring and incident cycle) |
| Three pillars | OpenTelemetry signals documentation, Google SRE book |
| Telemetry pipeline | OpenTelemetry documentation (instrument, export, collect) |
| Distributed trace across UI and services | OpenTelemetry documentation, W3C Trace Context |
| Error tracking flow with source maps | Sentry documentation (source maps, releases), MDN |
| SLI, SLO, SLA table | Google SRE book and Workbook |
| Post-mortem template | Google SRE book |

### Items marked VERIFY in Chapter 5
Vendor features, hosting options and cost models; the keepalive size limit; Global Privacy Control and consent rules (not legal advice); the OpenTelemetry browser SDK status and package names; Sentry SDK option names; Grafana Faro and the way browsers send data to Prometheus; every external link.

### Code verification for Chapter 5 (Node 22, Playwright with Chromium, sandbox without network)
Ran and produced the numbers quoted: structured-logger, sampling, error-grouping, source-map-demo, api-error-handling, trace-fetch, consent-gate, sli-slo, anomaly-detection, alert-dedupe, release-health, ingest-server, global-error-handler, batched-logger with unload-delivery, replay-recorder with replay-demo.
Syntax-checked only: opentelemetry-web.js, sentry-init.js.
Not parsed or run (no JSX or TypeScript tooling and no npm): ErrorBoundary.jsx, angular-error-handler.ts.
Simulations (SLO, anomaly, alerts, rollout) use seeded random numbers, so they show the shape of the effect and are not measurements of a real system.

## Chapter 6: Accessibility

All prose, code and diagrams are original. Facts below describe public standards and documentation, and several pages were not opened from the sandbox. Legal dates and scope change, so they are marked VERIFY in the text. This is not legal advice.

### Facts and where they come from
| Fact in the chapter | Source (VERIFY before quoting in writing) |
|---|---|
| WCAG 2.2 became a W3C Recommendation in October 2023, adds nine criteria, removes 4.1.1 Parsing. Contrast 4.5:1 text, 3:1 large text and UI components. Target size 24 x 24 CSS px. Reflow at 320 CSS px. Flashing limit of three per second | W3C WCAG 2.2 and "Understanding WCAG" |
| ARIA rules, roles, keyboard patterns (tabs, menu, dialog, combobox, grid, tree, slider) | W3C WAI-ARIA and ARIA Authoring Practices Guide |
| ADA Title II web rule uses WCAG 2.1 AA. Compliance dates extended by one year in April 2026 (large entities April 2027, small April 2028) | ada.gov web rule pages and the DOJ interim final rule, found by web search on 2026-11-18 |
| European Accessibility Act applies from 28 June 2025. EN 301 549 refers to WCAG 2.1 AA. Microenterprises providing services are exempt | EU Directive 2019/882 and summaries found by web search on 2026-11-18 |
| Section 508 refers to WCAG 2.0 A and AA | US Access Board Section 508 refresh. Not re-checked |
| About one in six people live with a significant disability | World Health Organization estimate. Marked VERIFY |
| Automated tools find roughly a third to a half of issues | Government audit studies (about 30 to 40 percent of problems) and Deque analysis (a higher share by count). Marked VERIFY and hedged |
| Common failures: low contrast, missing alt, missing labels, empty links and buttons, missing language | WebAIM Million survey. Marked VERIFY |
| Colour vision deficiency about 8% of men, 0.5% of women | Common statistic. Marked VERIFY |
| Permanent, temporary and situational view of disability | Microsoft Inclusive Design toolkit |

### Concept credits for redrawn diagrams
Every diagram was drawn again from scratch (Mermaid or a table). No image was copied or embedded. License status of the originals was not checked.

| Figure (chapter 6) | Idea taken from |
|---|---|
| Permanent, temporary, situational table | Microsoft Inclusive Design toolkit |
| POUR principles | W3C "Understanding WCAG", web.dev Learn Accessibility |
| DOM to accessibility tree | web.dev Learn Accessibility, Chrome DevTools accessibility documentation |
| Alt text decision flow | W3C WAI Images tutorial, web.dev images lesson |
| Modal focus trap | ARIA Authoring Practices Guide, MDN dialog element |
| Contrast thresholds | W3C "Understanding WCAG" 1.4.3 and 1.4.11, WebAIM |
| Audit process | W3C WAI WCAG-EM |
| Combobox contract | ARIA Authoring Practices Guide "Combobox with listbox popup" |

### Items marked VERIFY in Chapter 6
Legal dates and scope; the global disability estimate; screen reader survey data and browser pairings; WebAIM figures; the share of issues automation finds; library and option names (jsx-a11y, jest-axe, @axe-core/playwright, Storybook, Angular CDK, React Aria); browser support for `inert`, `popover` and `dialog` details; whether `inert` content is exposed in the accessibility tree (it was in the Chromium test); every external link.

### Code verification for Chapter 6 (Node 22, Playwright 1.62 with Chromium, sandbox without network)
Ran and produced the results quoted: contrast, a11y-tree, semantic-vs-div, keyboard-widgets (with tabs-widget), hiding-content, form-a11y, live-regions (with announcer), focus-modal, spa-route-focus, media-preferences, reflow-zoom, mini-audit (with bad-page and good-page), combobox-test (with combobox). The browser demos read Chrome's accessibility tree and drive the keyboard. They cannot hear a screen reader.
Syntax-checked only: eslint.config.js, storybook-a11y.js, playwright-axe.spec.js.
Not parsed or run (no JSX, TypeScript or npm): Dialog.jsx, route-focus.jsx, angular-a11y.ts, jest-axe.test.js, a11y-ci.yml.

## Chapter 7: Testing

All prose, code and diagrams are original. Facts below describe public documentation and well-known writing on testing, and several pages were not opened from the sandbox, so details are marked VERIFY in the text.

### Facts and where they come from
| Fact in the chapter | Source (VERIFY before quoting in writing) |
|---|---|
| The test pyramid: many fast unit tests, fewer service tests, few end-to-end tests | Martin Fowler "TestPyramid"; Ham Vocke "The Practical Test Pyramid" (martinfowler.com) |
| The testing trophy: static analysis at the base, mostly integration tests, "write tests that resemble how the software is used" | Kent C. Dodds "The Testing Trophy and Testing Classifications" and "Write tests. Not too many. Mostly integration" |
| Query priority (role, label, text, then test id) and behaviour over implementation | Testing Library "Guiding Principles" and "About Queries" |
| Actionability checks (attached, visible, stable, enabled, not covered), web-first assertions, traces, sharding, `toHaveScreenshot` | Playwright documentation: "Auto-waiting", "Best Practices", "Visual comparisons", "Trace Viewer" |
| Mocking at the network boundary, `onUnhandledRequest` | Mock Service Worker documentation |
| Consumer-driven contracts, broker, "can I deploy" | Pact documentation; Ian Robinson "Consumer-Driven Contracts" (martinfowler.com) |
| Feature toggles and canary releases | Pete Hodgson "Feature Toggles", Danilo Sato "CanaryRelease" (martinfowler.com). Page titles marked VERIFY |
| Mutation testing as a check of test quality | Stryker Mutator documentation |
| Automated accessibility tools find a part of the problems (a third to a half) | See Chapter 6 sources. Marked VERIFY and hedged |
| Ten-minute target for a pull request pipeline | Common practice, not a standard. Marked VERIFY |
| Cypress browser support and multi-origin limits, Chromatic and cloud device service features | Vendor documentation. Not re-checked. Marked VERIFY |

### Concept credits for redrawn diagrams
Every diagram was drawn again from scratch (Mermaid, inline SVG or a table). No image was copied or embedded. License status of the originals was not checked.

| Figure (chapter 7) | Idea taken from |
|---|---|
| Pyramid and trophy shapes and table | Martin Fowler "TestPyramid", Kent C. Dodds "The Testing Trophy" |
| Mocking layers | Mock Service Worker documentation, Kent C. Dodds on mocking |
| Behaviour against implementation, query order | Testing Library documentation |
| Actionability checks | Playwright documentation "Auto-waiting" |
| Visual regression loop | Playwright "Visual comparisons", Chromatic documentation |
| Storybook flow | Storybook interaction testing and Chromatic documentation |
| Accessibility checks by level | W3C WAI "Evaluating Web Accessibility", axe-core documentation |
| Contract testing flow | Ian Robinson and Martin Fowler "Consumer-Driven Contracts", Pact documentation |
| Test pipeline | Humble and Farley "Continuous Delivery", Martin Fowler on deployment pipelines |
| Production techniques table | Pete Hodgson "Feature Toggles", Danilo Sato "CanaryRelease" |

### Items marked VERIFY in Chapter 7
Tool capabilities and pricing (Cypress, Chromatic, Percy, cloud device services, Playwright and Storybook option names); library API names and versions (Vitest, Jest, MSW v2, Testing Library, Pact JS, Storybook CSF 3 and `@storybook/test`); GitHub Actions versions and flags; the ten-minute pipeline target; the share of accessibility problems that automation finds; article titles by Fowler, Hodgson, Sato and others; every external link.

### Code verification for Chapter 7 (Node 22, Playwright 1.62 with Chromium only, sandbox without network)
Ran and produced the results quoted: cart.test.js (10 pass), mocking.test.js (5 pass) with debounce.js and search-controller.js, weak.test.js with Node coverage (cart.js 100% lines, branches and functions), mutation-demo.js (weak 10%, strong 90%), snapshot-brittle.test.js (3 pass, 1 expected failure), test-levels.js, selectors.js, network-mocking.js, flaky-e2e.js, parallel-sim.js (seeded simulation), png-diff.js with visual-diff.js, contract-test.js, cross-device.js (emulation in Chromium, no WebKit or Firefox).
Syntax-checked only (`node --input-type=module --check`): vitest.config.js, msw-handlers.js, playwright.config.js, checkout.spec.js, Button.stories.js, pact-consumer.test.js. checkout.cy.js was checked with `node --check`.
Not parsed or run (no JSX, TypeScript, YAML tooling or npm): Cart.test.jsx, cart.component.spec.ts, ci-tests.yml.
Jest, Vitest, Testing Library, MSW, Cypress, Storybook, Chromatic and Pact were not installed, so the unit-test demos use `node:test`, whose `mock.fn`, `mock.method` and `mock.timers` work like their Jest and Vitest counterparts.
