import { test, expect } from '@playwright/test';
import {
    loginViaUI,
    seedSuperAdminCompanyAndStaff,
    type SeededRoleUsers,
} from './helpers/auth';

/**
 * Kullanıcının arayüzde gördüğü menü ve tıklamalarla ulaştığı sayfalar.
 * super_admin / admin / technician ayrımı — backend ayakta ve E2E_API_URL (veya VITE_API_URL) ile uyumlu olmalı.
 *
 * Çalıştırma (örnek):
 *   cd frontend && E2E_API_URL=http://localhost:8001 npx playwright test e2e/role-ui-journeys.spec.ts
 */
test.describe('Rol bazlı UI akışları (sidebar + tıklama)', () => {
    test.describe.configure({ mode: 'serial' });

    let seeded: SeededRoleUsers;

    test.beforeAll(async () => {
        seeded = await seedSuperAdminCompanyAndStaff(`roles-${Date.now()}`);
    });

    test.describe('Super admin', () => {
        test('sidebar: IT Danışmanlık → Şirketler; Yeni Şirket sihirbazına gider', async ({ page }) => {
            await loginViaUI(page, seeded.superAdmin.email, seeded.superAdmin.password);
            await page.waitForLoadState('domcontentloaded');

            await page.getByTestId('nav-it-consulting').click();
            await page.getByTestId('nav--companies').click();

            await expect(page).toHaveURL(/\/companies$/);
            await expect(page.getByTestId('companies-page')).toBeVisible();
            await expect(page.getByRole('heading', { name: 'Şirketler' }).first()).toBeVisible();

            await page.getByTestId('create-company-btn').click();
            await expect(page).toHaveURL(/\/companies\/new/);
            await expect(page.getByRole('heading', { name: 'Yeni Otel Oluştur' })).toBeVisible();
        });
    });

    test.describe('Admin (otel)', () => {
        test('/companies doğrudan açılamaz; dashboard’a yönlendirilir', async ({ page }) => {
            await loginViaUI(page, seeded.admin.email, seeded.admin.password);
            await page.waitForLoadState('domcontentloaded');

            await page.goto('/companies', { waitUntil: 'domcontentloaded' });
            await expect(page).toHaveURL(/\/dashboard/);
        });

        test('CRM Talepler ekranına ulaşır (admin)', async ({ page }) => {
            await loginViaUI(page, seeded.admin.email, seeded.admin.password);
            // Daraltılmış sidebar’da CRM alt menüsü (nav-crm) DOM’da olmayabilir; kullanıcı da sıkça URL ile gider.
            await page.goto('/crm/requests');
            await expect(page).toHaveURL(/\/crm/);
            await expect(page.locator('body')).toBeVisible();
        });

        test('Kullanıcı Yönetimi sayfasına ulaşır (admin)', async ({ page }) => {
            await loginViaUI(page, seeded.admin.email, seeded.admin.password);
            await page.goto('/users');
            await expect(page).toHaveURL(/\/users/);
            await expect(page.getByRole('heading', { name: 'Kullanıcı Yönetimi' })).toBeVisible();
        });
    });

    test.describe('Teknisyen', () => {
        test('Şirketler yok; talepler; /companies → dashboard (tek giriş)', async ({ page }) => {
            await loginViaUI(page, seeded.technician.email, seeded.technician.password);
            await page.waitForLoadState('domcontentloaded');

            await expect(page.getByRole('link', { name: 'Şirketler' })).toHaveCount(0);

            await page.goto('/tickets', { waitUntil: 'domcontentloaded' });
            await expect(page).toHaveURL(/\/tickets/);
            await expect(page.getByRole('heading', { name: 'Servis Talepleri' })).toBeVisible();

            await page.goto('/companies', { waitUntil: 'domcontentloaded' });
            await expect(page).toHaveURL(/\/dashboard/);
        });
    });
});
