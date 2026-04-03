import { test, expect } from '@playwright/test';
import { seedTestUser, loginViaUI } from './helpers/auth';

test.describe('Surveys Module', () => {
    let testEmail: string;
    let testPassword: string;

    test.beforeAll(async () => {
        const user = await seedTestUser({ name: 'Survey UI User' });
        testEmail = user.email;
        testPassword = user.password;
    });

    test('should navigate to surveys page', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.goto('/surveys');
        await page.waitForLoadState('domcontentloaded');

        const body = page.locator('body');
        await expect(body).toBeVisible();
    });

    test('should display surveys list or empty state', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.goto('/surveys');
        await page.waitForLoadState('domcontentloaded');

        await page.waitForTimeout(2000);

        const hasContent = await page.locator('table, [class*="card"], [class*="Card"], [class*="empty"], [class*="Empty"]').count();
        expect(hasContent).toBeGreaterThan(0);
    });
});
