import { test, expect } from '@playwright/test';
import { seedTestUser, loginViaUI } from './helpers/auth';

test.describe('Authentication Flow', () => {
    let testEmail: string;
    let testPassword: string;

    test.beforeAll(async () => {
        // Seed a user via API
        const user = await seedTestUser({ name: 'Auth Test User' });
        testEmail = user.email;
        testPassword = user.password;
    });

    test('should show login page', async ({ page }) => {
        await page.goto('/login');
        await page.waitForLoadState('domcontentloaded');

        // Should contain email and password inputs
        await expect(page.locator('input[type="email"], input[name="email"]')).toBeVisible();
        await expect(page.locator('input[type="password"], input[name="password"]')).toBeVisible();
        await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test('should login with valid credentials', async ({ page }) => {
        await loginViaUI(page, testEmail, testPassword);

        // Should be redirected to dashboard or main page
        await expect(page).not.toHaveURL(/\/login/);

        // Should see some dashboard content
        const body = page.locator('body');
        await expect(body).toBeVisible();
    });

    test('should show error with invalid credentials', async ({ page }) => {
        await page.goto('/login');
        await page.waitForLoadState('domcontentloaded');

        await page.fill('input[type="email"], input[name="email"]', 'wrong@email.com');
        await page.fill('input[type="password"], input[name="password"]', 'wrongpassword');
        await page.click('button[type="submit"]');

        // Should remain on login page or show error
        await page.waitForTimeout(2000);

        // Either stays on login page or shows error toast
        const isStillOnLogin = page.url().includes('/login');
        const hasError = await page.locator('[role="alert"], .toast, [data-sonner-toast]').count() > 0;

        expect(isStillOnLogin || hasError).toBeTruthy();
    });

    test('should redirect unauthenticated users to login', async ({ page }) => {
        // Clear any stored tokens
        await page.goto('/');
        await page.evaluate(() => localStorage.clear());

        await page.goto('/dashboard');
        await page.waitForLoadState('domcontentloaded');

        // Should be redirected to login
        await page.waitForURL(/\/(login)/, { timeout: 10000 });
    });
});
