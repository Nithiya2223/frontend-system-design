// contract-test.js: a consumer-driven contract in 60 lines. Run: node contract-test.js (Node only)
// The FRONTEND writes down exactly what it needs from an endpoint. The BACKEND runs that file against its real handler in its own pipeline.
// A breaking change fails the backend build before it reaches the frontend. Tools such as Pact do this with more features.
const contract = {                       // owned by the consumer (the web app), stored in the backend's pipeline
  consumer: 'web-app', provider: 'orders-api',
  interactions: [
    { name: 'get one order', request: { method: 'GET', path: '/orders/42' },
      response: { status: 200, body: { id: 'number', status: 'string', total: 'number', items: [{ sku: 'string', qty: 'number' }] } } },
    { name: 'order not found', request: { method: 'GET', path: '/orders/0' }, response: { status: 404, body: { error: 'string' } } },
  ],
};

// A "type matcher": the contract states SHAPES, not exact values, so the provider can change data freely.
function matches(expected, actual, path = 'body') {
  if (Array.isArray(expected)) return Array.isArray(actual) && actual.length > 0 ? actual.flatMap((a, i) => matches(expected[0], a, `${path}[${i}]`)) : [`${path}: expected a non-empty array`];
  if (typeof expected === 'object') return actual && typeof actual === 'object' ? Object.entries(expected).flatMap(([k, v]) => (k in actual ? matches(v, actual[k], `${path}.${k}`) : [`${path}.${k}: missing`])) : [`${path}: expected an object`];
  return typeof actual === expected ? [] : [`${path}: expected ${expected}, got ${typeof actual}`];
}
function verify(handler) {
  const failures = [];
  for (const i of contract.interactions) {
    const res = handler(i.request);
    if (res.status !== i.response.status) failures.push(`${i.name}: status ${res.status}, expected ${i.response.status}`);
    matches(i.response.body, res.body).forEach((f) => failures.push(`${i.name}: ${f}`));
  }
  return failures;
}

// THE PROVIDER, version 1 and version 2. Version 2 "cleans up" the API: renames total to amount and items.qty to quantity.
const v1 = ({ path }) => (path === '/orders/42' ? { status: 200, body: { id: 42, status: 'shipped', total: 89.5, items: [{ sku: 'TRAIL-1', qty: 1 }], createdAt: '2026-01-01' } } : { status: 404, body: { error: 'not found' } });
const v1b = ({ path }) => { const r = v1({ path }); if (r.status === 200) r.body.carrier = 'DHL'; return r; };            // an ADDED field: safe for consumers
const v2 = ({ path }) => (path === '/orders/42' ? { status: 200, body: { id: 42, status: 'shipped', amount: 89.5, items: [{ sku: 'TRAIL-1', quantity: 1 }] } } : { status: 404, body: { error: 'not found' } });

for (const [name, handler] of [['provider v1', v1], ['provider v1 plus a new field', v1b], ['provider v2 (renamed fields)', v2]]) {
  const f = verify(handler);
  console.log(`${name.padEnd(30)} ${f.length ? 'FAILS the contract' : 'passes'}`); f.forEach((x) => console.log(`   - ${x}`));
}
console.log('\nAdding a field is safe. Renaming or removing one the web app uses fails the PROVIDER build, so it is caught before release.');
