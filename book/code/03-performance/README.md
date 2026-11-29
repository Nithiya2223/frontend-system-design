# Chapter 3 code: Performance

Node 20 or newer. Run from this folder. Each demo prints a small table: the **unoptimized** version, the **optimized** version, and what changed.

## How the measurements work

The browser demos start their own tiny local server and drive headless Chromium with Playwright. Delays (a slow stylesheet, a slow API) are **simulated on the server**, so the effect is large and repeatable, and the page code is real. Treat the numbers as an illustration of the *size and direction* of an effect. On your machine and on real networks the absolute values will differ, so run them and compare the ratios.

```bash
npm install                         # once: installs playwright (and web-vitals for the browser snippet)
npx playwright install chromium     # once: downloads the browser
node critical-path.js               # then any demo below
```

## Browser demos (need Playwright)

| File | Topic | What it shows |
| --- | --- | --- |
| `critical-path.js` | 3.1, 3.6 | First paint with blocking CSS and a sync script, then deferred, then critical CSS inlined |
| `script-loading.js` | 3.5 | `sync` vs `async` vs `defer` for a slow third-party script |
| `observe-vitals.js` | 3.3 | LCP, CLS, long tasks and a slow click, measured with `PerformanceObserver` |
| `text-waterfall.js` | 3.4 | A request waterfall as text, from Resource Timing. Pass any URL: `node text-waterfall.js https://example.com` |
| `code-splitting.js` | 3.5 | JavaScript downloaded at load with a static import vs a dynamic `import()` |
| `image-formats.js` | 3.6 | PNG vs JPEG vs WebP sizes from the browser's own encoders (synthetic picture) |
| `lazy-images.js` | 3.6 | Images fetched at load with and without `loading="lazy"` |
| `layout-shift.js` | 3.6 | CLS from an undimensioned image and a late banner, and the fixes |
| `cache-policies.js` | 3.7 | What a second visit costs under no caching, `no-cache` + ETag, and `immutable` |
| `sw-strategies.js` | 3.7 | Service worker cache-first, network-first and stale-while-revalidate, online and offline |
| `resource-hints.js` | 3.8 | `preload` on an image that is otherwise found late |
| `rendering-patterns/measure.js` | 3.9 | CSR, SSR, SSG, ISR, streaming and islands, same page, same simulated latency |
| `layout-thrashing.js` | 3.10 | Interleaved reads and writes vs batched |
| `compositor-animation.js` | 3.10 | Animating `left` vs `transform`: layouts run per second |
| `virtual-list.js` | 3.10 | 20,000 DOM rows vs a windowed list |
| `worker-offload.js` | 3.10 | A 1 second job on the main thread vs in a Web Worker |
| `memory-leak.js` | 3.10 | A leaked listener keeps removed components alive |

`lib.js` holds the shared helpers (local server, browser launcher, `paintTime`, a PNG generator, a table printer).

## Node only (nothing to install)

| File | Topic | What it shows |
| --- | --- | --- |
| `p75-thresholds.js` | 3.3 | Why field data uses the 75th percentile |
| `rum-collector.js` | 3.3 | A tiny real-user-monitoring server that reports p75 per metric and device |
| `bundle-budget.js` | 3.3 | A CI check that fails when gzip size passes a budget (`node bundle-budget.js dist budget.json`) |
| `impact-calculator.js` | 3.2 | Turn a measured uplift into a revenue estimate |
| `compression-js-css.js` | 3.5 | gzip and Brotli on real JavaScript and CSS (pass your own files) |
| `swr-cache.js` | 3.7 | Stale-while-revalidate for data in about 30 lines |
| `parallel-requests.js` | 3.8 | Three independent calls one after another vs `Promise.all` |
| `h2-multiplexing.js` | 3.8 | 24 requests over HTTP/1.1 (6 sockets) vs HTTP/2 (1 connection) |
| `debounce-throttle.js` | 3.10 | Call counts for 100 events |
| `metric-triage.js` | 3.11 | From a set of metrics to the first thing to investigate |
| `rendering-patterns/server.js` | 3.9 | The six patterns as a server (imported by `measure.js`) |

## Snippets and configuration (not run by a script)

- `web-vitals-client.js`: report Core Web Vitals with the `web-vitals` library (bundle it for the browser).
- `service-worker-offline.js`: precache the shell and serve it offline. Register it as `/sw.js`.
- `network-aware.js`: adapt to `saveData` and slow connections, and show an offline banner.
- `lighthouserc.json`: example Lighthouse CI assertions. Check option names against the current Lighthouse CI documentation (VERIFY).
