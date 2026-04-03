import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './helpers/test-app';
import { TestFactory } from './helpers/test-factory';
import { authRequest } from './helpers/auth-helper';
import request from 'supertest';

describe('ReservationsModule (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let adminToken: string;
    let companyId: string;
    let reservationId: string;

    beforeAll(async () => {
        ({ app, prisma } = await createTestApp());

        const company = await TestFactory.createCompany(prisma);
        companyId = company.id;

        const admin = await TestFactory.createAdminWithToken(app, companyId);
        adminToken = admin.token;
    });

    afterAll(async () => {
        try {
            await prisma.reservation.deleteMany({ where: { companyId } });
        } catch (e) { }
        await TestFactory.cleanupCompany(prisma, companyId);
        await app.close();
    });

    it('POST /api/guest/reservations - create a reservation', async () => {
        const api = authRequest(app, adminToken);
        const res = await api.post('/api/guest/reservations', {
            guestName: 'Ali Yılmaz',
            roomNumber: '301',
            date: '2026-04-15',
            time: '14:00',
            pax: 2,
            notes: 'Late check-in',
        });

        expect(res.status).toBe(201);
        expect(res.body.guestName).toBe('Ali Yılmaz');
        expect(res.body.roomNumber).toBe('301');
        reservationId = res.body.id;
    });

    it('GET /api/guest/reservations - list reservations', async () => {
        const api = authRequest(app, adminToken);
        const res = await api.get('/api/guest/reservations');

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBeGreaterThan(0);
    });

    it('GET /api/guest/reservations/:id - get single reservation', async () => {
        const api = authRequest(app, adminToken);
        const res = await api.get(`/api/guest/reservations/${reservationId}`);

        expect(res.status).toBe(200);
        expect(res.body.id).toBe(reservationId);
    });

    it('PATCH /api/guest/reservations/:id - update reservation', async () => {
        const api = authRequest(app, adminToken);
        const res = await api.patch(`/api/guest/reservations/${reservationId}`, {
            notes: 'Updated notes',
            pax: 3,
        });

        expect(res.status).toBe(200);
    });

    it('DELETE /api/guest/reservations/:id - delete reservation', async () => {
        // Create a throwaway reservation to delete
        const api = authRequest(app, adminToken);
        const createRes = await api.post('/api/guest/reservations', {
            guestName: 'Delete Me',
            roomNumber: '999',
            date: '2026-04-20',
            time: '10:00',
        });

        const delRes = await api.delete(`/api/guest/reservations/${createRes.body.id}`);
        expect(delRes.status).toBe(200);
    });

    it('GET /api/guest/reservations - 401 without token', async () => {
        await request(app.getHttpServer())
            .get('/api/guest/reservations')
            .expect(401);
    });
});
