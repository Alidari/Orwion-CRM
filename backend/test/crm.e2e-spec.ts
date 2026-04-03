import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('CrmModule (e2e)', () => {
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

        // 1. Create Company
        const comp = await prisma.company.create({ data: { name: 'CRM Test Hotel' } });
        companyId = comp.id;

        // 2. Setup Admin
        const reg = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: `crm-admin-${Date.now()}@test.com`,
                password: 'password123',
                name: 'CRM Admin',
                role: 'admin',
                companyId: companyId
            });
        accessToken = reg.body.access_token;
    });

    afterAll(async () => {
        await app.close();
    });

    it('/api/crm/requests (POST) - Create a guest request', () => {
        return request(app.getHttpServer())
            .post('/api/crm/requests')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({
                guestName: 'John Doe',
                roomNumber: '101',
                department: 'front-desk',
                priority: 'medium',
                originalMessage: 'I need extra towels',
                language: 'en',
            })
            .expect(201)
            .then((res) => {
                expect(res.body.originalMessage).toBe('I need extra towels');
                // Check if translation exists (Gemini API might be active or mocked in service)
                if (res.body.translatedMessage) {
                    expect(typeof res.body.translatedMessage).toBe('string');
                }
            });
    });

    it('/api/crm/stats (GET) - Should return CRM statistics', () => {
        return request(app.getHttpServer())
            .get('/api/crm/stats')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then((res) => {
                expect(res.body.totalRequests).toBeDefined();
                expect(res.body.byDepartment).toBeDefined();
                expect(typeof res.body.byDepartment).toBe('object');
            });
    });

    it('/api/crm/guests (GET) - Should list guests', () => {
        return request(app.getHttpServer())
            .get('/api/crm/guests')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then((res) => {
                // Service returns { data: [], meta: {} }
                expect(res.body.data).toBeDefined();
                expect(Array.isArray(res.body.data)).toBe(true);
            });
    });
});
