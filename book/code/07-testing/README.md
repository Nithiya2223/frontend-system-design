# Chapter 7 code: Testing

Node 20 or newer. Run from this folder. The unit tests use **Node's built-in test runner** (`node --test`), which needs no install. Its `mock.fn`, `mock.method` and `mock.timers` work like `jest.fn`, `jest.spyOn` and `jest.useFakeTimers`, so the ideas carry over to Jest and Vitest directly.

```bash
npm install                         # once (Playwright for the browser demos)
npx playwright install chromium     # once
node --test cart.test.js            # then any demo below
```

## Node-only
| File | Topic | What it shows |
| --- | --- | --- |
| `cart.js` with `cart.test.js` | 7.2 | Pure-function tests, table-driven cases, error cases. `node --test cart.test.js` |
| `mocking.test.js` (with `debounce.js`, `search-controller.js`) | 7.2 | Spies, fake timers, an injected fake API, stale-answer race, mocking `fetch` |
| `snapshot-brittle.test.js` | 7.5 | A markup snapshot fails on a harmless refactor, a behaviour test does not (one failure is expected) |
| `weak.test.js` and `mutation-demo.js` | 7.7 | 100% line coverage with weak checks, and a mutation score that exposes it. `node --test --experimental-test-coverage weak.test.js` |
| `contract-test.js` | 7.6 | A consumer-driven contract, a safe change and a breaking change |
| `parallel-sim.js` | 7.4, 7.7 | Wall time against worker count, and how flake rates add up across a suite |

## Browser demos (need Playwright)
| File | Topic | What it shows |
| --- | --- | --- |
| `test-levels.js` | 7.1 | The same feature at unit, component and end-to-end level against three seeded bugs, with the time of each |
| `selectors.js` | 7.3 | Four ways to find a button before and after a refactor |
| `network-mocking.js` | 7.3 | Every state of a data screen, and mocking the function against mocking the network |
| `flaky-e2e.js` | 7.4 | A fixed sleep against a waiting assertion, and shared state against isolated state, 30 runs each |
| `visual-diff.js` (with `png-diff.js`) | 7.5 | Screenshot comparison, tolerance, and masking dynamic content |
| `cross-device.js` | 7.6 | One page on four device profiles |

## Not run in the book sandbox (no network for npm)
`vitest.config.js`, `msw-handlers.js`, `playwright.config.js`, `checkout.spec.js`, `Button.stories.js` and `pact-consumer.test.js` were syntax-checked only. `Cart.test.jsx`, `cart.component.spec.ts`, `checkout.cy.js` and `ci-tests.yml` were not parsed or run. Library option names are marked VERIFY in the chapter.
