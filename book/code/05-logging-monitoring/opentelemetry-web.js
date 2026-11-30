// opentelemetry-web.js: OpenTelemetry tracing in the browser. Needs: npm install @opentelemetry/api @opentelemetry/sdk-trace-web
// @opentelemetry/instrumentation-fetch @opentelemetry/exporter-trace-otlp-http @opentelemetry/context-zone. Not run here (VERIFY package
// names and versions: the web SDK changes often).
import { WebTracerProvider, BatchSpanProcessor } from '@opentelemetry/sdk-trace-web';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { FetchInstrumentation } from '@opentelemetry/instrumentation-fetch';
import { ZoneContextManager } from '@opentelemetry/context-zone';
import { Resource } from '@opentelemetry/resources';
import { trace } from '@opentelemetry/api';

const provider = new WebTracerProvider({
  resource: new Resource({ 'service.name': 'shop-web', 'service.version': '2026.11.3', 'deployment.environment': 'production' }),
  spanProcessors: [new BatchSpanProcessor(new OTLPTraceExporter({ url: 'https://collector.example.com/v1/traces' }))],   // batching, like our logger
});
provider.register({ contextManager: new ZoneContextManager() });

registerInstrumentations({ instrumentations: [new FetchInstrumentation({
  propagateTraceHeaderCorsUrls: [/^https:\/\/api\.example\.com/],     // add the W3C traceparent header only to YOUR api (needs CORS to allow it)
  ignoreUrls: [/collector\.example\.com/],                              // never trace the telemetry itself
})] });

// A manual span around a user action, so the trace starts at the click and not at the request.
const tracer = trace.getTracer('checkout');
export async function placeOrder(cart) {
  return tracer.startActiveSpan('click place-order', async (span) => {
    try { span.setAttribute('cart.items', cart.items.length); return await fetch('https://api.example.com/orders', { method: 'POST', body: JSON.stringify(cart) }); }
    catch (e) { span.recordException(e); span.setStatus({ code: 2 }); throw e; }                                     // 2 = ERROR
    finally { span.end(); }
  });
}
