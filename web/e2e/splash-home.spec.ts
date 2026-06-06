import { test, expect } from '@playwright/test';

test.describe('Navigation Splash → Home', () => {
  test('affiche le splash puis navigue vers la home', async ({ page }) => {
    await page.goto('/splash');
    await expect(page.getByRole('heading', { name: 'KongoImmo' })).toBeVisible();
    await page.getByRole('link', { name: /Explorer les biens/i }).click();
    await expect(page).toHaveURL(/\/home/);
    await expect(page.getByText('Bienvenue')).toBeVisible();
  });
});
