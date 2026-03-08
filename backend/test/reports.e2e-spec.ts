import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('ReportsModule (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let accessToken: string;
    let companyId: string;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.setGlobalPrefix('api');
        app.useGlobalPipes(new ValidationPipe());
        await app.init();

        prisma = app.get<PrismaService>(PrismaService);

        // Create test company
        const comp = await prisma.company.create({ data: { name: `Reports Test Hotel ${Date.now()}` } });
        companyId = comp.id;

        // Create admin user
        const reg = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: `reports-admin-${Date.now()}@test.com`,
                password: 'password123',
                name: 'Reports Admin',
                role: 'admin',
                companyId,
            });
        accessToken = reg.body.access_token;

        // Seed a ticket and a guest request
        const adminUser = await prisma.user.findFirst({ where: { companyId } });
        const createdById = reg.body.user?.id ?? adminUser?.id ?? '';

        await prisma.ticket.create({
            data: {
                title: 'Test Ticket',
                description: 'Test description',
                status: 'completed',
                priority: 'medium',
                companyId,
                createdById,
            },
        });

        await prisma.guestRequest.create({
            data: {
                guestName: 'Test Guest',
                roomNumber: '101',
                originalMessage: 'Test request',
                department: 'front-desk',
                companyId,
                resolvedAt: new Date(),
            },
        });
    });

    afterAll(async () => {
        await prisma.guestRequest.deleteMany({ where: { companyId } });
        await prisma.ticket.deleteMany({ where: { companyId } });
        await app.close();
    });

    it('GET /api/reports/tickets-summary → 200, returns array', () => {
        return request(app.getHttpServer())
            .get('/api/reports/tickets-summary')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then(res => {
                expect(Array.isArray(res.body)).toBe(true);
                if (res.body.length > 0) {
                    expect(res.body[0]).toHaveProperty('name');
                    expect(res.body[0]).toHaveProperty('value');
                }
            });
    });

    it('GET /api/reports/guest-requests-summary → 200, returns array', () => {
        return request(app.getHttpServer())
            .get('/api/reports/guest-requests-summary')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then(res => {
                expect(Array.isArray(res.body)).toBe(true);
            });
    });

    it('GET /api/reports/monthly-activity → 200, returns 6 months', () => {
        return request(app.getHttpServer())
            .get('/api/reports/monthly-activity')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then(res => {
                expect(Array.isArray(res.body)).toBe(true);
                expect(res.body.length).toBe(6);
                expect(res.body[0]).toHaveProperty('name');
                expect(res.body[0]).toHaveProperty('ticket');
                expect(res.body[0]).toHaveProperty('request');
            });
    });

    it('GET /api/reports/department-performance → 200, returns array', () => {
        return request(app.getHttpServer())
            .get('/api/reports/department-performance')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then(res => {
                expect(Array.isArray(res.body)).toBe(true);
                if (res.body.length > 0) {
                    expect(res.body[0]).toHaveProperty('name');
                    expect(res.body[0]).toHaveProperty('totalRequests');
                }
            });
    });

    it('GET /api/reports/resolution-time → 200, returns 4 buckets', () => {
        return request(app.getHttpServer())
            .get('/api/reports/resolution-time')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then(res => {
                expect(Array.isArray(res.body)).toBe(true);
                expect(res.body.length).toBe(4);
                expect(res.body[0]).toHaveProperty('name');
                expect(res.body[0]).toHaveProperty('value');
            });
    });

    it('GET /api/reports/export?type=tickets → 200, returns array', () => {
        return request(app.getHttpServer())
            .get('/api/reports/export?type=tickets')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then(res => {
                expect(Array.isArray(res.body)).toBe(true);
                if (res.body.length > 0) {
                    expect(res.body[0]).toHaveProperty('ID');
                    expect(res.body[0]).toHaveProperty('Durum');
                }
            });
    });

    it('GET /api/reports/export?type=requests → 200, returns array', () => {
        return request(app.getHttpServer())
            .get('/api/reports/export?type=requests')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then(res => {
                expect(Array.isArray(res.body)).toBe(true);
                if (res.body.length > 0) {
                    expect(res.body[0]).toHaveProperty('Misafir');
                    expect(res.body[0]).toHaveProperty('Departman');
                }
            });
    });

    it('GET /api/reports/tickets-summary → 401, without token', () => {
        return request(app.getHttpServer())
            .get('/api/reports/tickets-summary')
            .expect(401);
    });
});
