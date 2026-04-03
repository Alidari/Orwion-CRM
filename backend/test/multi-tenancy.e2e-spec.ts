import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';

describe('Multi-Tenancy Isolation (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let jwtService: JwtService;

    let companyA: any;
    let companyB: any;
    let tokenA: string;
    let tokenB: string;

    // Increase Jest timeout for E2E
    jest.setTimeout(30000);

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
        app.setGlobalPrefix('api');
        await app.init();

        prisma = app.get<PrismaService>(PrismaService);
        jwtService = app.get<JwtService>(JwtService);

        // Setup test data
        companyA = await prisma.company.create({ data: { name: 'Company A' } });
        companyB = await prisma.company.create({ data: { name: 'Company B' } });

        const userA = await prisma.user.create({
            data: {
                email: `userA-${Date.now()}@test.com`,
                password: 'password',
                name: 'User A',
                role: 'admin',
                companyId: companyA.id,
            }
        });

        const userB = await prisma.user.create({
            data: {
                email: `userB-${Date.now()}@test.com`,
                password: 'password',
                name: 'User B',
                role: 'admin',
                companyId: companyB.id,
            }
        });

        tokenA = jwtService.sign({ sub: userA.id, email: userA.email, companyId: userA.companyId, role: userA.role });
        tokenB = jwtService.sign({ sub: userB.id, email: userB.email, companyId: userB.companyId, role: userB.role });
    });

    afterAll(async () => {
        try {
            // Keep app alive if cleanup fails to avoid further errors in report
            const companyIds = [companyA.id, companyB.id];

            // Clean up created records selectively
            await prisma.guestRequest.deleteMany({ where: { companyId: { in: companyIds } } });
            await prisma.reservation.deleteMany({ where: { companyId: { in: companyIds } } });
            await prisma.user.deleteMany({ where: { companyId: { in: companyIds } } });
            await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
        } catch (e) {
            console.error('Cleanup failed (expected if tests failed setup):', e.message);
        } finally {
            await app.close();
        }
    });

    describe('Guest Requests Isolation', () => {
        it('should allow userA to create and see their own requests', async () => {
            const res = await request(app.getHttpServer())
                .post('/api/crm/requests')
                .set('Authorization', `Bearer ${tokenA}`)
                .send({
                    guestName: 'Test Guest',
                    roomNumber: '101',
                    department: 'housekeeping',
                    originalMessage: 'Need towels',
                });

            if (res.status !== 201) {
                console.error('POST /api/crm/requests failed:', JSON.stringify(res.body, null, 2));
            }
            expect(res.status).toBe(201);
            expect(res.body.companyId).toBe(companyA.id);

            const listRes = await request(app.getHttpServer())
                .get('/api/crm/requests')
                .set('Authorization', `Bearer ${tokenA}`);

            const items = listRes.body.data ?? listRes.body;
            expect(Array.isArray(items)).toBe(true);
            expect(items.some((req: { id: string }) => req.id === res.body.id)).toBeTruthy();
        });

        it('should NOT allow userB to see userA requests', async () => {
            const listRes = await request(app.getHttpServer())
                .get('/api/crm/requests')
                .set('Authorization', `Bearer ${tokenB}`);

            expect(listRes.status).toBe(200);
            const itemsB = listRes.body.data ?? listRes.body;
            const foundA = itemsB.find((req: { companyId: string }) => req.companyId === companyA.id);
            expect(foundA).toBeUndefined();
        });

        it('should NOT allow userB to update userA requests', async () => {
            const reqA = await prisma.guestRequest.findFirst({ where: { companyId: companyA.id } });
            if (!reqA) return; // Skip if prev failed

            const res = await request(app.getHttpServer())
                .patch(`/api/crm/requests/${reqA.id}`)
                .set('Authorization', `Bearer ${tokenB}`)
                .send({ status: 'completed' });

            expect(res.status).toBeGreaterThanOrEqual(400);
        });
    });

    describe('Reservations Isolation', () => {
        it('should enforce isolation for reservations', async () => {
            const resA = await prisma.reservation.create({
                data: {
                    guestName: 'Guest A',
                    roomNumber: 'A1',
                    date: '2024-05-20',
                    time: '19:00',
                    companyId: companyA.id
                }
            });

            const listResB = await request(app.getHttpServer())
                .get('/api/guest/reservations')
                .set('Authorization', `Bearer ${tokenB}`);

            expect(listResB.status).toBe(200);
            const foundA = listResB.body.find(r => r.id === resA.id);
            expect(foundA).toBeUndefined();
        });
    });
});
