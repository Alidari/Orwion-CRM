import { INestApplication } from '@nestjs/common';
import request from 'supertest';

/**
 * Registers a new user and returns the access token.
 */
export async function registerAndGetToken(
    app: INestApplication,
    overrides: {
        email?: string;
        password?: string;
        name?: string;
        role?: string;
        companyId?: string;
    } = {},
): Promise<{ token: string; userId: string }> {
    const payload = {
        email: overrides.email ?? `test-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@test.com`,
        password: overrides.password ?? 'password123',
        name: overrides.name ?? 'Test User',
        role: overrides.role ?? 'admin',
        ...(overrides.companyId ? { companyId: overrides.companyId } : {}),
    };

    const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(payload);

    if (!res.body.access_token) {
        // Try login as fallback
        const loginRes = await request(app.getHttpServer())
            .post('/api/auth/login')
            .send({ email: payload.email, password: payload.password });
        return {
            token: loginRes.body.access_token,
            userId: loginRes.body.user?.id,
        };
    }

    return {
        token: res.body.access_token,
        userId: res.body.user?.id,
    };
}

/**
 * Helper to make authenticated requests
 */
export function authRequest(app: INestApplication, token: string) {
    const server = app.getHttpServer();
    return {
        get: (url: string) =>
            request(server).get(url).set('Authorization', `Bearer ${token}`),
        post: (url: string, body?: any) =>
            request(server).post(url).set('Authorization', `Bearer ${token}`).send(body),
        patch: (url: string, body?: any) =>
            request(server).patch(url).set('Authorization', `Bearer ${token}`).send(body),
        delete: (url: string) =>
            request(server).delete(url).set('Authorization', `Bearer ${token}`),
    };
}
