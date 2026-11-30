// sentry-init.js: start an error tracker with release tagging, scrubbing and sampling. Needs: npm install @sentry/browser.
// Not run here. Option names follow the Sentry JavaScript SDK v8 (VERIFY against the current docs). Other vendors have equivalents.
import * as Sentry from '@sentry/browser';

Sentry.init({
  dsn: 'https://PUBLIC_KEY@o0.ingest.sentry.io/0',            // a public key: it only allows sending events
  release: 'shop-web@2026.11.3',                              // must match the release the source maps were uploaded for
  environment: 'production',
  sampleRate: 1.0,                                            // keep every error event
  tracesSampleRate: 0.1,                                      // keep 10% of performance traces
  ignoreErrors: ['ResizeObserver loop limit exceeded', /^Script error\.?$/],      // known noise
  denyUrls: [/extensions\//i, /^chrome:\/\//i, /^moz-extension:\/\//i],         // errors from browser extensions are not your bugs
  beforeSend(event) {                                         // the last chance to remove personal data
    if (event.request?.url) event.request.url = event.request.url.replace(/([?&](token|email)=)[^&]+/gi, '$1[redacted]');
    delete event.user?.email; delete event.user?.ip_address;
    return event;                                             // return null to drop the event
  },
  beforeBreadcrumb(crumb) { return crumb.category === 'ui.input' ? null : crumb; },    // do not record what people type
});
Sentry.setUser({ id: 'u-4821' });                             // an opaque id, not an email
Sentry.setTag('feature_flags', 'new-checkout:on');            // flag state makes a bug much easier to reproduce

// Upload source maps from CI, then delete them from the public build (CLI, VERIFY flags):
//   npx @sentry/cli sourcemaps inject ./dist && npx @sentry/cli sourcemaps upload --release shop-web@2026.11.3 ./dist && find dist -name '*.map' -delete
