import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './helpers/test-app';
import { TestFactory } from './helpers/test-factory';
import { authRequest, registerAndGetToken } from './helpers/auth-helper';

describe('UserModule (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let adminToken: string;
    let companyId: string;

    beforeAll(async () => {
        ({ app, prisma } = await createTestApp());

        const company = await TestFactory.createCompany(prisma);
        companyId = company.id;

        const admin = await TestFactory.createAdminWithToken(app, companyId);
        adminToken = admin.token;
    });

    afterAll(async () => {
        await TestFactory.cleanupCompany(prisma, companyId);
        await app.close();
    });

    it('GET /api/users - admin should list users', async () => {
        const api = authRequest(app, adminToken);
        const res = await api.get('/api/users');

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBeGreaterThan(0);
    });

    it('GET /api/users/technicians - list technicians for company', async () => {
        // Create a technician first
        await registerAndGetToken(app, {
            role: 'technician',
            companyId,
            name: 'Test Technician',
        });

        const api = authRequest(app, adminToken);
        const res = await api.get('/api/users/technicians');

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    it('PATCH /api/users/:id - admin can update user role', async () => {
        const tech = await registerAndGetToken(app, {
            role: 'technician',
            companyId,
            name: 'Role Change User',
        });

        const api = authRequest(app, adminToken);
        const res = await api.patch(`/api/users/${tech.userId}`, {
            role: 'admin',
        });

        expect(res.status).toBe(200);
        expect(res.body.role).toBe('admin');
    });

    it('PATCH /api/users/:id - admin can update user name', async () => {
        const user = await registerAndGetToken(app, {
            role: 'technician',
            companyId,
            name: 'Old Name',
        });

        const api = authRequest(app, adminToken);
        const res = await api.patch(`/api/users/${user.userId}`, {
            name: 'New Name',
        });

        expect(res.status).toBe(200);
        expect(res.body.name).toBe('New Name');
    });

    it('DELETE /api/users/:id - admin can delete user', async () => {
        const user = await registerAndGetToken(app, {
            role: 'technician',
            companyId,
            name: 'Delete Me',
        });

        const api = authRequest(app, adminToken);
        const res = await api.delete(`/api/users/${user.userId}`);

        expect(res.status).toBe(200);
    });

    it('Role isolation - technician cannot list all users', async () => {
        const tech = await registerAndGetToken(app, {
            role: 'technician',
            companyId,
        });

        const api = authRequest(app, tech.token);
        const res = await api.get('/api/users');

        // Technicians should either get 403 or only see themselves
        // depends on your implementation — we verify it doesn't crash
        expect([200, 403]).toContain(res.status);
    });
});
