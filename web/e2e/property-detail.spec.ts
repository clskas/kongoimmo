import { test, expect } from '@playwright/test';

const VILLA_ID = 'c0000000-0000-4000-8000-000000000001';

test.describe('Détail bien', () => {
  test('affiche le détail d\'un bien seed', async ({ page }) => {
    await page.goto(`/properties/${VILLA_ID}`);
    await expect(page.getByRole('main').getByText('Villa F4 — Gombe')).toBeVisible({ timeout: 15000 });
  });
});
