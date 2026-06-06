import { test, expect } from '@playwright/test';
import { loginViaOtpUi } from './helpers/auth';

test.describe('Gestion & Agence (auth)', () => {
  test('dashboard propriétaire charge avec auth', async ({ page }) => {
    await loginViaOtpUi(page, '+243900000001', '/gestion');
    await expect(page.getByText('Revenus du mois')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('main').getByText('Mes biens')).toBeVisible();
  });

  test('dashboard agence charge avec auth agence', async ({ page }) => {
    await loginViaOtpUi(page, '+243900000006', '/agence');
    await expect(page).toHaveURL(/\/agence/, { timeout: 15000 });
    await expect(page.getByText('Immo Congo SARL')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Biens portefeuille')).toBeVisible();
  });
});
