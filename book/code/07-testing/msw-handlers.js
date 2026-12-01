// msw-handlers.js: Mock Service Worker v2 in a unit test. Not run in the book sandbox (no npm). VERIFY the API for your version.
// MSW intercepts real network requests (fetch, XHR) at the network boundary. The app code is unchanged, and the same handlers
// can serve tests, Storybook and local development. In the browser it uses a service worker, in Node it patches the request layer.
import { http, HttpResponse, delay } from 'msw';
import { setupServer } from 'msw/node';

export const handlers = [
  http.get('/api/orders', () => HttpResponse.json([{ id: 1, status: 'shipped' }, { id: 2, status: 'pending' }])),
  http.post('/api/coupon', async ({ request }) => {
    const { code } = await request.json();
    return code === 'SAVE10' ? HttpResponse.json({ discount: 0.1 }) : HttpResponse.json({ error: 'invalid' }, { status: 422 });
  }),
];
export const server = setupServer(...handlers);

// test/setup.js
//   beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));   // a request nobody described fails the test: catches URL typos
//   afterEach(() => server.resetHandlers());                           // per-test overrides are removed
//   afterAll(() => server.close());

// In one test, override a handler to test a failure or a slow answer:
//   server.use(http.get('/api/orders', () => new HttpResponse(null, { status: 500 })));
//   server.use(http.get('/api/orders', async () => { await delay(2000); return HttpResponse.json([]); }));
//   server.use(http.get('/api/orders', () => HttpResponse.error()));   // a network failure
