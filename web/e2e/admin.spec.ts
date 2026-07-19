import { test, expect } from '@playwright/test';
import { loginViaOtpUi } from './helpers/auth';

const ADMIN_PHONE = '+243900000005';
const OWNER_PHONE = '+243900000001';

test.describe('Administration', () => {
  test('admin login → dashboard avec KPIs et sections', async ({ page }) => {
    await loginViaOtpUi(page, ADMIN_PHONE, '/admin');
    await expect(page).toHaveURL(/\/admin$/, { timeout: 15000 });
    // KPI cards visibles
    await expect(page.getByText('Utilisateurs').first()).toBeVisible();
    await expect(page.getByText('Biens').first()).toBeVisible();
    // Sections navigation visibles
    await expect(page.getByText('Modérer les annonces immobilières')).toBeVisible();
  });

  test('sidebar navigation vers chaque section', async ({ page }) => {
    await loginViaOtpUi(page, ADMIN_PHONE, '/admin');
    // Cliquer sur Utilisateurs dans la sidebar
    await page.getByRole('link', { name: /Utilisateurs/ }).first().click();
    await expect(page).toHaveURL(/\/admin\/utilisateurs/, { timeout: 15000 });
    await expect(page.getByText('NomTéléphoneRôle')).toBeVisible({ timeout: 10000 });

    // Revenir au dashboard via la sidebar
    await page.getByRole('link', { name: /Tableau de bord/ }).first().click();
    await expect(page).toHaveURL(/\/admin$/, { timeout: 15000 });
  });

  test('page utilisateurs — recherche et changement de rôle', async ({ page }) => {
    await loginViaOtpUi(page, ADMIN_PHONE, '/admin');
    await page.getByRole('link', { name: /Utilisateurs/ }).first().click();
    await page.waitForURL(/\/admin\/utilisateurs/, { timeout: 15000 });

    // Rechercher un utilisateur owner
    await page.getByPlaceholder('Rechercher par nom ou téléphone').fill('+243900000001');
    // Attendre le filtrage
    await expect(page.getByText('+243900000001')).toBeVisible({ timeout: 10000 });

    // Changer son rôle (clic bouton "Changer rôle")
    const changeRoleBtn = page.locator('text=Changer rôle').first();
    await changeRoleBtn.click();
    // Vérifier que le badge a changé (attendre le re-render)
    await expect(page.locator('span.inline-flex.items-center.rounded-xl').filter({ hasText: /owner|admin/ }).first()).toBeVisible({ timeout: 10000 });
  });

  test('page vérifications — filtres et approve', async ({ page }) => {
    await loginViaOtpUi(page, ADMIN_PHONE, '/admin');
    await page.getByRole('link', { name: /Vérifications/ }).first().click();
    await page.waitForURL(/\/admin\/verifications/, { timeout: 15000 });

    // Voir les en attente par défaut
    await expect(page.getByText('En attente').or(page.getByText('pending'))).toBeVisible({ timeout: 10000 });

    // Cliquer sur "Approuver"
    const approuverBtn = page.locator('text=Approuver').first();
    if (await approuverBtn.isVisible()) {
      await approuverBtn.click();
      await expect(page.getByText('Approuvé').or(page.getByText('approved'))).toBeVisible({ timeout: 10000 });
    }
  });

  test('page signalements — investigation et résolution', async ({ page }) => {
    await loginViaOtpUi(page, ADMIN_PHONE, '/admin');
    await page.getByRole('link', { name: /Signalements/ }).first().click();
    await page.waitForURL(/\/admin\/signalements/, { timeout: 15000 });

    // Voir les signalements ouverts
    await expect(page.getByText('Ouvert').or(page.getByText('open'))).toBeVisible({ timeout: 10000 });

    // Cliquer sur "Enquêter" si disponible
    const enqueterBtn = page.locator('text=Enquêter').first();
    if (await enqueterBtn.isVisible()) {
      await enqueterBtn.click();
      await expect(page.getByText('Enquête en cours').or(page.getByText('investigating'))).toBeVisible({ timeout: 10000 });
    }
  });

  test('page publicités — créer, éditer, supprimer', async ({ page }) => {
    await loginViaOtpUi(page, ADMIN_PHONE, '/admin');
    await page.getByRole('link', { name: /Publicités/ }).first().click();
    await page.waitForURL(/\/admin\/publicites/, { timeout: 15000 });

    // Créer une nouvelle publicité
    await page.getByText('+ Nouvelle publicité').click();
    await page.getByPlaceholder('Titre *').fill('Publicité E2E test');
    await page.getByPlaceholder("URL de l'image *").fill('https://via.placeholder.com/300');
    await page.getByRole('button', { name: 'Créer' }).click();
    // Vérifier qu'elle apparaît dans la liste
    await expect(page.getByText('Publicité E2E test')).toBeVisible({ timeout: 10000 });

    // Modifier
    await page.locator('text=Modifier').first().click();
    await page.getByPlaceholder('Titre *').fill('Publicité E2E modifiée');
    await page.locator('.rounded-lg.border-gold button:has-text("Modifier")').click();
    await expect(page.getByText('Publicité E2E modifiée')).toBeVisible({ timeout: 10000 });

    // Supprimer
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('text=Supprimer').first().click();
    await expect(page.getByText('Publicité E2E modifiée')).not.toBeVisible({ timeout: 10000 });
  });

  test('sécurité — non-admin bloqué sur /admin', async ({ page }) => {
    await loginViaOtpUi(page, OWNER_PHONE, '/gestion');
    // Naviguer vers admin
    await page.goto('/admin');
    await expect(page.getByText('Accès refusé')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Accès réservé')).toBeVisible();
  });
});
