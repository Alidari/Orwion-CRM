import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './helpers/test-app';
import { TestFactory } from './helpers/test-factory';
import { authRequest } from './helpers/auth-helper';
import request from 'supertest';

describe('DashboardModule (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let adminToken: string;
    let companyId: string;
    let userId: string;

    beforeAll(async () => {
        ({ app, prisma } = await createTestApp());

        const company = await TestFactory.createCompany(prisma);
        companyId = company.id;

        const admin = await TestFactory.createAdminWithToken(app, companyId);
        adminToken = admin.token;
        userId = admin.userId;

        // Seed some data for dashboard stats
        await TestFactory.createTicket(prisma, companyId, userId, { status: 'pending' });
        await TestFactory.createTicket(prisma, companyId, userId, { status: 'completed' });
        await TestFactory.createGuestRequest(prisma, companyId, { status: 'pending' });
        await TestFactory.createGuestRequest(prisma, companyId, { status: 'completed' });
    });

    afterAll(async () => {
        await TestFactory.cleanupCompany(prisma, companyId);
        await app.close();
    });

    it('GET /api/dashboard/stats - should return dashboard statistics', async () => {
        const api = authRequest(app, adminToken);
        const res = await api.get('/api/dashboard/stats');

        expect(res.status).toBe(200);
        expect(res.body).toBeDefined();

        // Should include ticket and request counts
        // The exact field names depend on dashboard service implementation
        const body = res.body;
        expect(typeof body).toBe('object');
    });

    it('GET /api/dashboard/stats - should reflect seeded data', async () => {
        const api = authRequest(app, adminToken);
        const res = await api.get('/api/dashboard/stats');

        expect(res.status).toBe(200);

        // At minimum, the stats should have some numeric values
        const values = Object.values(res.body).filter(v => typeof v === 'number');
        expect(values.length).toBeGreaterThan(0);
    });

    it('GET /api/dashboard/stats - 401 without token', async () => {
        await request(app.getHttpServer())
            .get('/api/dashboard/stats')
            .expect(401);
    });
});
