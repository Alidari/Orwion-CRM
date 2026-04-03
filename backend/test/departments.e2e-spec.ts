import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('DepartmentsModule (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let accessToken: string;
    let companyId: string;
    let departmentId: string;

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
        const comp = await prisma.company.create({ data: { name: `Dept Test Hotel ${Date.now()}` } });
        companyId = comp.id;

        // 2. Setup Admin
        const reg = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: `dept-admin-${Date.now()}@test.com`,
                password: 'password123',
                name: 'Dept Admin',
                role: 'admin',
                companyId: companyId
            });
        accessToken = reg.body.access_token;
    });

    afterAll(async () => {
        await app.close();
    });

    it('POST /api/departments - should create a department', async () => {
        const res = await request(app.getHttpServer())
            .post('/api/departments')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({
                name: 'Spa',
                icon: 'Sparkles',
                color: 'bg-pink-500',
            })
            .expect(201);

        expect(res.body.name).toBe('Spa');
        expect(res.body.slug).toBe('spa');
        expect(res.body.icon).toBe('Sparkles');
        expect(res.body.companyId).toBe(companyId);
        departmentId = res.body.id;
    });

    it('GET /api/departments - should list active departments', async () => {
        const res = await request(app.getHttpServer())
            .get('/api/departments')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200);

        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.some((d: any) => d.name === 'Spa')).toBe(true);
    });

    it('PATCH /api/departments/:id - should update department', async () => {
        const res = await request(app.getHttpServer())
            .patch(`/api/departments/${departmentId}`)
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ name: 'Spa & Wellness', icon: 'Heart' })
            .expect(200);

        expect(res.body.name).toBe('Spa & Wellness');
        expect(res.body.icon).toBe('Heart');
    });

    it('POST /api/departments - should reject duplicate slug', async () => {
        const slug = 'duplicate-check';
        // First creation
        await request(app.getHttpServer())
            .post('/api/departments')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ name: 'Dup 1', slug })
            .expect(201);

        // Second creation with same slug
        await request(app.getHttpServer())
            .post('/api/departments')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ name: 'Dup 1', slug })
            .expect(409);
    });

    it('PATCH /api/departments/:id - should toggle isActive', async () => {
        const res = await request(app.getHttpServer())
            .patch(`/api/departments/${departmentId}`)
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ isActive: false })
            .expect(200);

        expect(res.body.isActive).toBe(false);

        // Should not appear in active list
        const listRes = await request(app.getHttpServer())
            .get('/api/departments')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200);

        expect(listRes.body.some((d: any) => d.id === departmentId)).toBe(false);

        // But should appear in admin list
        const adminRes = await request(app.getHttpServer())
            .get('/api/departments/all')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200);

        expect(adminRes.body.some((d: any) => d.id === departmentId)).toBe(true);
    });

    it('DELETE /api/departments/:id - should delete department', async () => {
        await request(app.getHttpServer())
            .delete(`/api/departments/${departmentId}`)
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200);

        const listRes = await request(app.getHttpServer())
            .get('/api/departments/all')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200);

        expect(listRes.body.some((d: any) => d.id === departmentId)).toBe(false);
    });

    it('POST /api/departments - different company can use same slug', async () => {
        // Create department in test company
        await request(app.getHttpServer())
            .post('/api/departments')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ name: 'Teknik', slug: 'teknik' })
            .expect(201);

        // Create another company and admin
        const comp2 = await prisma.company.create({ data: { name: `Dept Test Hotel 2 ${Date.now()}` } });
        const reg2 = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: `dept-admin2-${Date.now()}@test.com`,
                password: 'password123',
                name: 'Dept Admin 2',
                role: 'admin',
                companyId: comp2.id,
            });

        // Same slug in different company should work
        const res = await request(app.getHttpServer())
            .post('/api/departments')
            .set('Authorization', `Bearer ${reg2.body.access_token}`)
            .send({ name: 'Teknik', slug: 'teknik' })
            .expect(201);

        expect(res.body.slug).toBe('teknik');
        expect(res.body.companyId).toBe(comp2.id);
    });
});
