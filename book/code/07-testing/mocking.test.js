// mocking.test.js: spies, fake timers, a fake dependency and a mocked global. Run: node --test mocking.test.js
// Node's mock API (mock.fn, mock.method, mock.timers) mirrors jest.fn, jest.spyOn and jest.useFakeTimers.
const test = require('node:test');
const assert = require('node:assert/strict');
const { debounce } = require('./debounce');
const { createSearch } = require('./search-controller');

test('a spy records calls and arguments', () => {
  const callback = test.mock.fn();
  callback('a', 1); callback('b', 2);
  assert.equal(callback.mock.calls.length, 2);
  assert.deepEqual(callback.mock.calls[1].arguments, ['b', 2]);
});

test('debounce with fake timers: no real waiting, exact control of time', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fn = t.mock.fn();
  const d = debounce(fn, 300);
  d('h'); d('he'); d('hel');                         // three quick calls
  t.mock.timers.tick(299);
  assert.equal(fn.mock.calls.length, 0);             // not yet: 1 ms short
  t.mock.timers.tick(1);
  assert.equal(fn.mock.calls.length, 1);             // exactly one call, with the last value
  assert.deepEqual(fn.mock.calls[0].arguments, ['hel']);
});

test('stale answers are ignored: a slow first request must not overwrite a newer one', async () => {
  const states = [];
  const pending = {};                                // we decide WHEN each fake request finishes
  const api = { search: (q) => new Promise((resolve) => { pending[q] = resolve; }) };
  const search = createSearch({ api, onState: (s) => states.push(s) });

  const first = search.flush('re');                  // request 1 starts
  const second = search.flush('react');              // request 2 starts, 1 is still pending
  pending.react(['React docs']);                     // the NEWER request answers first
  await second;
  pending.re(['Regex', 'Redux']);                    // the OLDER one answers last
  await first;

  const last = states.at(-1);
  assert.equal(last.status, 'ready');
  assert.deepEqual(last.results, ['React docs']);    // without the id check this would show the stale list
});

test('an API failure becomes an error state', async () => {
  const states = [];
  const api = { search: async () => { throw new Error('503 Service Unavailable'); } };
  await createSearch({ api, onState: (s) => states.push(s) }).flush('x');
  assert.deepEqual(states.map((s) => s.status), ['loading', 'error']);
  assert.equal(states.at(-1).message, '503 Service Unavailable');
});

test('mocking the global fetch at the boundary, and restoring it afterwards', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => ({ ok: true, json: async () => ({ url }) }));
  const res = await fetch('/api/orders?page=2');
  assert.deepEqual(await res.json(), { url: '/api/orders?page=2' });
  assert.equal(globalThis.fetch.mock.calls.length, 1);
});                                                  // the mock is removed automatically when the test ends
