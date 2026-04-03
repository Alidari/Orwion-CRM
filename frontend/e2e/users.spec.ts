import { test, expect } from '@playwright/test';
import { seedTestUser, loginViaUI } from './helpers/auth';

test.describe('User Management', () => {
    let testEmail: string;
    let testPassword: string;

    test.beforeAll(async () => {
        const user = await seedTestUser({ name: 'User Mgmt Admin', role: 'admin' });
        testEmail = user.email;
        testPassword = user.password;
    });

    test('should navigate to users page', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.goto('/users');
        await page.waitForLoadState('domcontentloaded');

        const body = page.locator('body');
        await expect(body).toBeVisible();
    });

    test('should display user list', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.goto('/users');
        await page.waitForLoadState('domcontentloaded');

        await page.waitForTimeout(2000);

        // Should have some kind of user listing
        const hasContent = await page.locator('table, [class*="card"], [class*="Card"]').count();
        expect(hasContent).toBeGreaterThan(0);
    });
});
