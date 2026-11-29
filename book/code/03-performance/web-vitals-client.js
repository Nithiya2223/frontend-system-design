// web-vitals-client.js (browser): report Core Web Vitals from real users with the web-vitals library.
// npm install web-vitals     (v5 at the time of writing, VERIFY the current API and version)
import { onLCP, onINP, onCLS, onTTFB } from 'web-vitals/attribution';   // the attribution build also says WHICH element or interaction was responsible

function send(metric) {
  const body = JSON.stringify({
    name: metric.name,                    // 'LCP', 'INP', 'CLS', 'TTFB'
    value: metric.value,                  // ms, except CLS (unitless)
    rating: metric.rating,                // 'good' | 'needs-improvement' | 'poor'
    id: metric.id,                        // unique per page load, so the server can ignore duplicates
    page: location.pathname,
    device: matchMedia('(max-width: 768px)').matches ? 'mobile' : 'desktop',
    cause: metric.attribution?.element || metric.attribution?.interactionTarget || null,   // for example the CSS selector of the LCP element
  });
  // sendBeacon survives the page being closed. Fall back to fetch with keepalive.
  if (!navigator.sendBeacon('/rum', body)) fetch('/rum', { method: 'POST', body, keepalive: true });
}

onLCP(send); onINP(send); onCLS(send); onTTFB(send);   // each calls back when its value is final or changes, so de-duplicate by id on the server
// Single-page apps: these report once per document. Route changes are not new page loads (VERIFY soft-navigation support).
