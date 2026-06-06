import { test, expect } from '@playwright/test';
import { loginViaOtpUi } from './helpers/auth';

test.describe('Connexion OTP', () => {
  test('login avec OTP mock (propriétaire seed)', async ({ page }) => {
    await loginViaOtpUi(page, '+243900000001', '/gestion');
    await expect(page.getByText('Revenus du mois')).toBeVisible({ timeout: 15000 });
  });
});
