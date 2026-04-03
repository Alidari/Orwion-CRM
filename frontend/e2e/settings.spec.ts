import { test, expect } from '@playwright/test';
import { seedTestUser, loginViaUI } from './helpers/auth';

test.describe('Settings Page', () => {
    let testEmail: string;
    let testPassword: string;

    test.beforeAll(async () => {
        const user = await seedTestUser({ name: 'Settings UI User', role: 'admin' });
        testEmail = user.email;
        testPassword = user.password;
    });

    test('should navigate to settings page', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.goto('/settings');
        await page.waitForLoadState('domcontentloaded');

        const body = page.locator('body');
        await expect(body).toBeVisible();
    });

    test('should display settings tabs/sections', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.goto('/settings');
        await page.waitForLoadState('domcontentloaded');

        await page.waitForTimeout(2000);

        // Settings should have tabs or sections
        const hasContent = await page.locator('[role="tablist"], [class*="tab"], [class*="Tab"], [class*="card"], [class*="Card"]').count();
        expect(hasContent).toBeGreaterThan(0);
    });
});
