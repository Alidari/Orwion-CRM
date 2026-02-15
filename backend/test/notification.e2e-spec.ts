import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('NotificationModule (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let accessToken: string;
    let userId: string;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.setGlobalPrefix('api');
        app.useGlobalPipes(new ValidationPipe());
        await app.init();

        prisma = app.get<PrismaService>(PrismaService);

        // Register and login
        const email = `test-${Date.now()}@example.com`;
        const regRes = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email,
                password: 'password123',
                name: 'Test User',
                role: 'admin',
            });

        if (!regRes.body.access_token) {
            console.error('Registration failed:', regRes.body);
            throw new Error('Registration failed');
        }

        accessToken = regRes.body.access_token;
        userId = regRes.body.user.id;
    });

    afterAll(async () => {
        await app.close();
    });

    it('should create a notification when a ticket is created and assigned', async () => {
        // 1. Create a company
        const compRes = await request(app.getHttpServer())
            .post('/api/companies')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ name: 'Test Corp' });
        const companyId = compRes.body.id;

        // 2. Create a ticket assigned to current user
        await request(app.getHttpServer())
            .post('/api/tickets')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({
                title: 'Urgent Issue',
                description: 'Something is broken',
                companyId,
                priority: 'high',
                assignedToId: userId,
                createdById: userId,
            })
            .expect(201);

        // 3. Check notifications
        return request(app.getHttpServer())
            .get('/api/notifications')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then((res) => {
                expect(Array.isArray(res.body)).toBe(true);
                expect(res.body.length).toBeGreaterThan(0);
                expect(res.body[0].title).toBe('Yeni Ticket Atandı');
            });
    });

    it('should mark notifications as read', async () => {
        const notifs = await request(app.getHttpServer())
            .get('/api/notifications')
            .set('Authorization', `Bearer ${accessToken}`);

        const notifId = notifs.body[0].id;

        await request(app.getHttpServer())
            .patch(`/api/notifications/${notifId}/read`)
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200);

        const updatedNotifs = await request(app.getHttpServer())
            .get('/api/notifications')
            .set('Authorization', `Bearer ${accessToken}`);

        const found = updatedNotifs.body.find(n => n.id === notifId);
        expect(found.isRead).toBe(true);
    });
});
