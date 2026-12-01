// vitest.config.js: unit and component tests in a simulated browser. Needs: npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom
// @testing-library/user-event @vitest/coverage-v8. Not run in the book sandbox (no npm). The same ideas apply to Jest (jest.config.js).
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',                       // a simulated DOM: fast, but no layout, no real CSS, no real browser engine
    setupFiles: ['./test/setup.js'],            // loads jest-dom matchers, starts the MSW server, resets mocks after each test
    include: ['src/**/*.test.{js,jsx,ts,tsx}'],
    restoreMocks: true,                         // every spy is restored after each test, so tests cannot leak into each other
    coverage: { provider: 'v8', reporter: ['text', 'lcov'], thresholds: { lines: 80, branches: 70 } },   // a floor, not a goal
  },
});
