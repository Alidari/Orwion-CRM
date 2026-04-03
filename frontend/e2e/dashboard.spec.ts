import { test, expect } from '@playwright/test';
import { seedTestUser, loginViaUI } from './helpers/auth';

test.describe('Dashboard', () => {
    let testEmail: string;
    let testPassword: string;

    test.beforeAll(async () => {
        const user = await seedTestUser({ name: 'Dashboard User' });
        testEmail = user.email;
        testPassword = user.password;
    });

    test('should display dashboard after login', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);

        // Wait for dashboard content to load
        await page.waitForLoadState('domcontentloaded');

        // Dashboard should be visible (check for common dashboard elements)
        const body = page.locator('body');
        await expect(body).toBeVisible();

        // Should have some stat cards or dashboard widgets
        // Look for common patterns in the dashboard
        const hasCards = await page.locator('[class*="card"], [class*="Card"]').count();
        expect(hasCards).toBeGreaterThan(0);
    });

    test('should show sidebar navigation', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);
        await page.waitForLoadState('domcontentloaded');

        // Sidebar should be visible on desktop
        const sidebar = page.locator('nav, [class*="sidebar"], [class*="Sidebar"]');
        const sidebarCount = await sidebar.count();
        expect(sidebarCount).toBeGreaterThan(0);
    });
});
