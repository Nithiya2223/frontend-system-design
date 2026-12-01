// checkout.spec.js: a Playwright Test end-to-end test with good habits. Not run in the book sandbox (needs @playwright/test). VERIFY the API.
import { test, expect } from '@playwright/test';

test.describe('checkout', () => {
  test.beforeEach(async ({ request }) => {
    await request.post('/test-api/reset', { data: { user: 'asha', cart: [{ sku: 'TRAIL-1', qty: 2 }] } });   // each test creates its own data
  });

  test('a signed-in user can pay for the cart', async ({ page }) => {
    await page.goto('/cart');
    await page.getByLabel('Coupon').fill('SAVE10');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByRole('status')).toHaveText('Total: 50.99');          // web-first assertion: retries until it passes or times out
    await page.getByRole('button', { name: 'Checkout' }).click();
    await page.getByLabel('Card number').fill('4242 4242 4242 4242');
    await page.getByRole('button', { name: 'Pay' }).click();
    await expect(page.getByRole('heading', { name: 'Thank you for your order' })).toBeVisible();
    await expect(page).toHaveURL(/\/orders\/\d+/);
  });

  test('shows a clear message when the payment service is down', async ({ page }) => {
    await page.route('**/api/pay', (route) => route.fulfill({ status: 503, body: 'unavailable' }));   // control the one dependency we do not own
    await page.goto('/checkout');
    await page.getByRole('button', { name: 'Pay' }).click();
    await expect(page.getByRole('alert')).toContainText('could not process');
  });
});
// Habits: no waitForTimeout (wait for a condition), no shared accounts or data, locators by role, one reason to fail per test,
// and mock third-party services (payments, maps, analytics) so your test does not depend on someone else's uptime.
