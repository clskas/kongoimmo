import { test, expect } from '@playwright/test';

test.describe('Routes protégées', () => {
  test('redirige vers login sans auth', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await page.goto('/gestion');
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
    await expect(page.getByRole('button', { name: /Recevoir le code OTP/i })).toBeVisible();
  });
});
