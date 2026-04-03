import { Page, expect } from '@playwright/test';

/**
 * Backend tabanı — tarayıcının kullandığı API kökü ile aynı olmalı (aksi halde seed/login uyuşmaz).
 * Öncelik: E2E_API_URL → VITE_BACKEND_URL → VITE_API_URL → localhost:8001
 */
export function getE2eApiUrl(): string {
    return (
        process.env.E2E_API_URL ||
        process.env.VITE_BACKEND_URL ||
        process.env.VITE_API_URL ||
        'http://localhost:8001'
    );
}

/**
 * Register a test user via API and return the credentials.
 */
export async function seedTestUser(overrides: {
    email?: string;
    password?: string;
    name?: string;
    role?: string;
    companyId?: string;
} = {}): Promise<{ email: string; password: string; token: string; userId: string }> {
    const email = overrides.email ?? `pw-test-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@test.com`;
    const password = overrides.password ?? 'password123';

    const res = await fetch(`${getE2eApiUrl()}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            email,
            password,
            name: overrides.name ?? 'Playwright User',
            role: overrides.role ?? 'admin',
            ...(overrides.companyId ? { companyId: overrides.companyId } : {}),
        }),
    });

    const raw = await res.text();
    let data: { access_token?: string; user?: { id?: string }; message?: string } = {};
    try {
        data = raw ? JSON.parse(raw) : {};
    } catch {
        /* ignore */
    }
    if (!res.ok) {
        throw new Error(`Seed register başarısız: ${res.status} ${raw.slice(0, 300)}`);
    }
    if (!data.access_token) {
        throw new Error(`Seed register yanıtında token yok: ${raw.slice(0, 300)}`);
    }
    return { email, password, token: data.access_token, userId: data.user?.id ?? '' };
}

/**
 * Create a company via API
 */
export async function seedCompany(token: string, name?: string): Promise<string> {
    const res = await fetch(`${getE2eApiUrl()}/api/companies`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
            name: name ?? `PW Hotel ${Date.now()}`,
        }),
    });

    const raw = await res.text();
    const data = raw ? JSON.parse(raw) : {};
    if (!res.ok) {
        throw new Error(`Seed company başarısız: ${res.status} ${raw.slice(0, 300)}`);
    }
    return data.id as string;
}

/**
 * Login through the UI.
 * Assumes the page is on the login page or will be redirected there.
 */
export async function loginViaUI(page: Page, email: string, password: string) {
    // networkidle giriş sayfasında Sentry/analytics yüzünden sık takılır.
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('login-email-input').waitFor({ state: 'visible' });

    await page.getByTestId('login-email-input').fill(email);
    await page.getByTestId('login-password-input').fill(password);
    const loginResponse = page.waitForResponse(
        (res) => res.url().includes('/api/auth/login') && res.request().method() === 'POST',
        { timeout: 25_000 },
    );
    await page.getByTestId('login-submit-btn').click();
    const res = await loginResponse;
    if (!res.ok()) {
        const body = await res.text().catch(() => '');
        throw new Error(`Giriş API başarısız: ${res.status()} ${body.slice(0, 200)}`);
    }

    // React Router SPA — navigation olayı her zaman gelmez; URL’yi poll et.
    await expect
        .poll(() => {
            try {
                return new URL(page.url()).pathname;
            } catch {
                return '/login';
            }
        }, { timeout: 25_000 })
        .not.toContain('/login');
}

export type SeededRoleUsers = {
    superAdmin: { email: string; password: string; token: string };
    admin: { email: string; password: string };
    technician: { email: string; password: string };
    companyId: string;
};

/**
 * Tek çağrıda: super_admin, aynı otelde admin + technician kullanıcıları (API üzerinden).
 * UI testlerinde gerçek menü / yetki ayrımını doğrulamak için.
 */
export async function seedSuperAdminCompanyAndStaff(prefix?: string): Promise<SeededRoleUsers> {
    const id = prefix ?? `e2e-${Date.now()}`;
    const password = 'password123';

    const superEmail = `${id}-super@test.com`;
    const superSeed = await seedTestUser({
        email: superEmail,
        password,
        role: 'super_admin',
        name: 'E2E Super Admin',
    });

    const companyId = await seedCompany(superSeed.token, `E2E Otel ${id}`);

    const adminEmail = `${id}-admin@test.com`;
    await seedTestUser({
        email: adminEmail,
        password,
        role: 'admin',
        companyId,
        name: 'E2E Admin',
    });

    const techEmail = `${id}-tech@test.com`;
    await seedTestUser({
        email: techEmail,
        password,
        role: 'technician',
        companyId,
        name: 'E2E Teknisyen',
    });

    return {
        superAdmin: { email: superEmail, password, token: superSeed.token },
        admin: { email: adminEmail, password },
        technician: { email: techEmail, password },
        companyId,
    };
}
