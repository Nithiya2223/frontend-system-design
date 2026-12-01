// pact-consumer.test.js: a consumer contract test with Pact JS. Not run in the book sandbox (needs @pact-foundation/pact). VERIFY the API for your version.
// contract-test.js in this folder shows the idea in plain Node. Pact adds a mock provider, a file you publish, a broker and "can I deploy" checks.
import { PactV3, MatchersV3 } from '@pact-foundation/pact';
import { getOrder } from './ordersApi';
const { integer, string, decimal, eachLike } = MatchersV3;

const provider = new PactV3({ consumer: 'web-app', provider: 'orders-api' });

test('web-app can read one order', () => {
  provider
    .given('order 42 exists')
    .uponReceiving('a request for order 42')
    .withRequest({ method: 'GET', path: '/orders/42' })
    .willRespondWith({ status: 200, headers: { 'Content-Type': 'application/json' },
      body: { id: integer(42), status: string('shipped'), total: decimal(89.5), items: eachLike({ sku: string('TRAIL-1'), qty: integer(1) }) } });

  return provider.executeTest(async (mock) => {                    // our REAL client code talks to a Pact mock server
    const order = await getOrder(mock.url, 42);
    expect(order.total).toBe(89.5);
  });                                                              // the contract file is written, then the BACKEND verifies it in its own pipeline
});
