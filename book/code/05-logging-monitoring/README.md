# Chapter 5 code: Logging and Monitoring

Node 20 or newer. Run from this folder. Each demo prints what happened, with counts or timings.

```bash
npm install                         # once (Playwright for the browser demos)
npx playwright install chromium     # once
node structured-logger.js           # then any demo below
```

Browser demos start a tiny local server and drive headless Chromium. Everything is simulated locally, so treat timings as direction, not promises.

## Node-only demos
| File | Topic | What it shows |
| --- | --- | --- |
| `structured-logger.js` | 5.2 | Levels, context, PII redaction, and the volume of logs per day |
| `sampling.js` | 5.2 | Random vs per-session sampling, and keeping every error |
| `error-grouping.js` | 5.3 | Fingerprints: 712 events become 3 issues. Breadcrumbs |
| `source-map-demo.js` | 5.3 | A minified stack frame translated by a source map |
| `api-error-handling.js` | 5.3 | Classifying fetch failures, retry rules, what to report |
| `trace-fetch.js` | 5.4 | One trace id from the browser to the database (`traceparent`) |
| `consent-gate.js` | 5.4 | Telemetry gated by consent category and Do Not Track |
| `sli-slo.js` | 5.6 | Error budget and burn-rate alerts vs a naive threshold |
| `anomaly-detection.js` | 5.6 | Static threshold vs a seasonal baseline |
| `alert-dedupe.js` | 5.6 | Flap damping, grouping, cooldown and routing |
| `release-health.js` | 5.7 | Staged rollout with auto-halt. Kill switch vs rollback vs hotfix |
| `ingest-server.js` | 5.8 | Validate, rate limit, deduplicate, enrich and aggregate client events |

## Browser demos (need Playwright)
| File | Topic | What it shows |
| --- | --- | --- |
| `global-error-handler.js` | 5.3 | `onerror`, `unhandledrejection`, resource errors, the "Script error." problem |
| `batched-logger.js` with `unload-delivery.js` | 5.4 | Batching, retry with backoff, bounded queue, sendBeacon and keepalive |
| `replay-recorder.js` with `replay-demo.js` | 5.4 | A session recorder that masks everything by default |

## Not run in the book sandbox (no network for npm)
`opentelemetry-web.js` and `sentry-init.js` were syntax-checked only. `ErrorBoundary.jsx` and `angular-error-handler.ts` were not parsed or run. Library option names are marked VERIFY in the chapter.
