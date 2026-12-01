// playwright.config.js: an end-to-end setup with retries, parallel workers, three browsers, a mobile profile and traces. Needs: npm install -D @playwright/test.
// Not run in the book sandbox (only the Playwright library with Chromium is installed here). VERIFY option names for your version.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,                              // tests of one file may run in parallel: they must not share state
  workers: process.env.CI ? 4 : undefined,          // on CI use a fixed number, locally use half the cores
  retries: process.env.CI ? 1 : 0,                  // one retry on CI. Track retried tests: they are flaky tests
  forbidOnly: !!process.env.CI,                     // fail the build if someone left test.only in
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',                        // record a full trace (DOM, network, screenshots) when a test is retried
    screenshot: 'only-on-failure',
  },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },   // start the app for the tests
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },                      // the Safari engine
    { name: 'mobile', use: { ...devices['Pixel 7'] } },                             // a viewport and touch profile, still Chromium
  ],
});
// Split a long run over machines:  npx playwright test --shard=1/4   (and 2/4, 3/4, 4/4 on other CI jobs)
// Open a recorded trace:           npx playwright show-trace test-results/.../trace.zip
