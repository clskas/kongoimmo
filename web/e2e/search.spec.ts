import { test, expect } from '@playwright/test';

test.describe('Page Recherche', () => {
  test('charge les biens et la carte', async ({ page }) => {
    await page.goto('/search');
    await expect(page.getByText('Rechercher')).toBeVisible();
    await expect(page.getByText('Carte OpenStreetMap')).toBeVisible();

    await expect(page.getByText('Villa F4 — Gombe')).toBeVisible({ timeout: 15000 });

    await page.waitForSelector('.leaflet-container', { timeout: 15000 });
    const markers = page.locator('.leaflet-marker-icon');
    await expect(markers.first()).toBeVisible({ timeout: 15000 });
    expect(await markers.count()).toBeGreaterThan(0);
  });
});
