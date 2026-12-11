import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

export async function loginViaOtpUi(
  page: Page,
  phone: string,
  redirect = '/gestion'
): Promise<void> {
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.goto(`/login?redirect=${redirect}`);
  await page.getByPlaceholder('+243900000001').fill(phone);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: /Recevoir le code OTP/i }).click();

  const hint = page.locator('.rounded-lg.bg-cream');
  await expect(hint).toBeVisible({ timeout: 15000 });
  const code = (await hint.textContent())?.match(/\d{6}/)?.[0];
  if (!code) throw new Error('Code OTP mock introuvable dans l\'UI');

  await page.getByPlaceholder('123456').fill(code);
  await page.getByRole('button', { name: /Se connecter/i }).click();
  await expect(page).toHaveURL(new RegExp(redirect.replace('/', '\\/')), { timeout: 15000 });
}
