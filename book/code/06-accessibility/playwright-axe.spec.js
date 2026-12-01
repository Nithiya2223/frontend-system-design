// playwright-axe.spec.js: axe-core in a real browser, in your end-to-end tests. Needs: npm install -D @playwright/test @axe-core/playwright. Not run here.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const path of ['/', '/checkout', '/login']) {
  test(`no WCAG A or AA violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations).toEqual([]);
  });
}

test('modal: opens, traps focus, closes with Escape and returns focus', async ({ page }) => {   // what axe cannot check, you test yourself
  await page.goto('/settings');
  const opener = page.getByRole('button', { name: 'Open settings' });
  await opener.focus(); await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  for (let i = 0; i < 6; i += 1) { await page.keyboard.press('Tab'); await expect(page.getByRole('dialog')).toContainText(await page.evaluate(() => document.activeElement.textContent || '')); }
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});
