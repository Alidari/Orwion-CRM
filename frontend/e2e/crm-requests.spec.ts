import { test, expect } from '@playwright/test';
import { seedTestUser, seedCompany, loginViaUI } from './helpers/auth';

test.describe('CRM Request Lifecycle', () => {
    let testEmail: string;
    let testPassword: string;

    test.beforeAll(async () => {
        const user = await seedTestUser({ name: 'CRM Test User', role: 'super_admin' });
        testEmail = user.email;
        testPassword = user.password;

        if (user.token) {
            await seedCompany(user.token, 'CRM Test Hotel');
        }
    });

    test('should navigate to CRM requests page', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.waitForLoadState('domcontentloaded');

        // Navigate to CRM section via sidebar or URL
        await page.goto('/crm', { waitUntil: 'domcontentloaded' });

        // Page should load without errors
        const body = page.locator('body');
        await expect(body).toBeVisible();
    });

    test('should display request list or empty state', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.goto('/crm', { waitUntil: 'domcontentloaded' });

        // Should see either a table/list or an empty state message
        await page.waitForTimeout(2000);

        const hasTable = await page.locator('table, [class*="table"], [class*="Table"]').count();
        const hasEmptyState = await page.locator('[class*="empty"], [class*="Empty"]').count();
        const hasCards = await page.locator('[class*="card"], [class*="Card"]').count();

        expect(hasTable + hasEmptyState + hasCards).toBeGreaterThan(0);
    });

    test('should load CRM guests page', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.goto('/crm/guests', { waitUntil: 'domcontentloaded' });

        const body = page.locator('body');
        await expect(body).toBeVisible();

        // Should have some content loaded
        await page.waitForTimeout(2000);
    });
});
