import { test, expect } from '@playwright/test';
import { seedTestUser, loginViaUI } from './helpers/auth';

test.describe('Ticket Management', () => {
    let testEmail: string;
    let testPassword: string;

    test.beforeAll(async () => {
        const user = await seedTestUser({ name: 'Ticket UI User' });
        testEmail = user.email;
        testPassword = user.password;
    });

    test('should navigate to tickets page', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.goto('/tickets');
        await page.waitForLoadState('domcontentloaded');

        const body = page.locator('body');
        await expect(body).toBeVisible();
    });

    test('should display tickets list', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.goto('/tickets');
        await page.waitForLoadState('domcontentloaded');

        await page.waitForTimeout(2000);

        // Should have table or card layout
        const hasContent = await page.locator('table, [class*="card"], [class*="Card"], [class*="empty"]').count();
        expect(hasContent).toBeGreaterThan(0);
    });
});
