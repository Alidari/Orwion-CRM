import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('CompanyController (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let accessToken: string;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.setGlobalPrefix('api');
        app.useGlobalPipes(new ValidationPipe());
        await app.init();

        prisma = app.get<PrismaService>(PrismaService);

        // Create a test admin user and get token
        const registerResponse = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: `superadmin-${Date.now()}@test.com`,
                password: 'password123',
                name: 'Super Admin User',
                role: 'super_admin',
            });

        accessToken = registerResponse.body.access_token;
    });

    afterAll(async () => {
        // Clean up test data if needed, or rely on a test DB
        await app.close();
    });

    it('/api/companies (POST) - Create a company', () => {
        return request(app.getHttpServer())
            .post('/api/companies')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({
                name: 'Test Company',
                address: '123 Test St',
                email: 'test@company.com',
            })
            .expect(201)
            .then((response) => {
                expect(response.body.name).toBe('Test Company');
                expect(response.body.id).toBeDefined();
            });
    });

    it('/api/companies (GET) - Get all companies', () => {
        return request(app.getHttpServer())
            .get('/api/companies')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then((response) => {
                expect(Array.isArray(response.body)).toBe(true);
                expect(response.body.length).toBeGreaterThan(0);
            });
    });

    it('/api/companies/:id (GET) - Get one company', async () => {
        const createRes = await request(app.getHttpServer())
            .post('/api/companies')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ name: 'Find Me' });

        const companyId = createRes.body.id;

        return request(app.getHttpServer())
            .get(`/api/companies/${companyId}`)
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then((response) => {
                expect(response.body.name).toBe('Find Me');
            });
    });

    it('/api/companies/:id (PATCH) - Update a company', async () => {
        const createRes = await request(app.getHttpServer())
            .post('/api/companies')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ name: 'Old Name' });

        const companyId = createRes.body.id;

        return request(app.getHttpServer())
            .patch(`/api/companies/${companyId}`)
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ name: 'New Name' })
            .expect(200)
            .then((response) => {
                expect(response.body.name).toBe('New Name');
            });
    });

    it('/api/companies/:id (DELETE) - Remove a company', async () => {
        const createRes = await request(app.getHttpServer())
            .post('/api/companies')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ name: 'Delete Me' });

        const companyId = createRes.body.id;

        await request(app.getHttpServer())
            .delete(`/api/companies/${companyId}`)
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200);

        return request(app.getHttpServer())
            .get(`/api/companies/${companyId}`)
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200)
            .then((res) => {
                expect(res.body).toEqual({});
            });
    });
});
