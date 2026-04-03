import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E test configuration for the CRM frontend.
 *
 * Local:  `npx playwright test` — backend genelde 8001; `run-e2e.sh --full` ayrı port (18001+) kullanır.
 * CI:     Backend started by the workflow, frontend auto-started via webServer
 *
 * Seed/API çağrıları `e2e/helpers/auth.ts` içinde: E2E_API_URL veya VITE_API_URL ile
 * çalışan backend adresi, tarayıcının kullandığı VITE_BACKEND_URL ile aynı olmalıdır.
 *
 * PLAYWRIGHT_WEB_PORT: `run-e2e.sh --full` geliştirici Vite’ını (3000) bozmamak için ayrı port kullanır.
 */
const webPort = Number(process.env.PLAYWRIGHT_WEB_PORT || 3000);
const defaultBaseURL = `http://localhost:${webPort}`;

export default defineConfig({
    testDir: './e2e',
    testTimeout: 60_000,
    fullyParallel: false, // DB-dependent → sequential
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
    reporter: [
        ['html', { open: process.env.CI ? 'never' : 'on-failure' }],
        ['list'],
    ],

    use: {
        baseURL: process.env.E2E_BASE_URL || defaultBaseURL,
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: 'on-first-retry',
        actionTimeout: 15000,
        navigationTimeout: 30000,
    },

    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
        // Uncomment for mobile testing
        // {
        //     name: 'mobile-chrome',
        //     use: { ...devices['Pixel 5'] },
        // },
    ],

    /* Start frontend dev server if not already running */
    webServer: {
        command: `yarn start --host --port ${webPort}`,
        port: webPort,
        // E2E_API_URL ile farklı backend portu kullanılıyorsa mevcut Vite’ı kullanma — yoksa tarayıcı hâlâ .env’deki 8001’e gider.
        reuseExistingServer: !(process.env.CI === 'true' || !!process.env.E2E_API_URL),
        timeout: 60000,
        env: {
            ...process.env,
            VITE_BACKEND_URL:
                process.env.VITE_BACKEND_URL ||
                process.env.E2E_API_URL ||
                'http://localhost:8001',
        },
    },
});
