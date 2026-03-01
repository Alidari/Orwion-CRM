import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('MenuController (e2e)', () => {
    let app: INestApplication;
    let adminToken: string;
    let superAdminToken: string;
    let adminCompanyId: string;
    let restaurantId = 'pruva'; // From MenuService RESTAURANTS

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.setGlobalPrefix('api');
        app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
        await app.init();

        // 1. Create super_admin
        const saRes = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: `sa-${Date.now()}@test.com`,
                password: 'password123',
                name: 'Super Admin',
                role: 'super_admin'
            });
        superAdminToken = saRes.body.access_token;

        // 2. Create a company
        const compRes = await request(app.getHttpServer())
            .post('/api/companies')
            .set('Authorization', `Bearer ${superAdminToken}`)
            .send({ name: 'Otel A' });
        adminCompanyId = compRes.body.id;

        // 3. Create company_admin
        const adminRes = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: `admin-${Date.now()}@test.com`,
                password: 'password123',
                name: 'Company Admin',
                role: 'admin',
                companyId: adminCompanyId
            });
        adminToken = adminRes.body.access_token;
    });

    afterAll(async () => {
        await app.close();
    });

    it('/api/restaurants/:id/menu (POST) - Create a menu item as Admin', async () => {
        const res = await request(app.getHttpServer())
            .post(`/api/restaurants/${restaurantId}/menu`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                name: 'Test Kebab',
                description: 'Acnı kebabı',
                price: 150,
                category: 'main'
            });

        expect(res.status).toBe(201);
        expect(res.body.name).toBe('Test Kebab');
        expect(res.body.companyId).toBe(adminCompanyId); // Ensures tenancy is working correctly
    });

    it('/api/restaurants (GET) - Returns restaurants with camelCase fields', async () => {
        const res = await request(app.getHttpServer())
            .get('/api/restaurants')
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);

        const pruva = res.body.find(r => r.id === restaurantId);
        expect(pruva).toBeDefined();

        // Verify camelCase fields exist
        expect(pruva).toHaveProperty('menuItems');
        expect(pruva).toHaveProperty('itemCount');

        // Ensure our previously created item is in there
        expect(pruva.itemCount).toBeGreaterThanOrEqual(1);
        expect(pruva.menuItems.some(i => i.name === 'Test Kebab')).toBe(true);
    });

    it('/api/restaurants/:id/menu (POST) - Create menu item as SuperAdmin for another company', async () => {
        // Create another company
        const compRes = await request(app.getHttpServer())
            .post('/api/companies')
            .set('Authorization', `Bearer ${superAdminToken}`)
            .send({ name: 'Otel B' });
        const companyBId = compRes.body.id;

        const res = await request(app.getHttpServer())
            .post(`/api/restaurants/${restaurantId}/menu`)
            .set('Authorization', `Bearer ${superAdminToken}`)
            .set('x-company-id', companyBId) // Impersonate Otel B
            .send({
                name: 'SuperAdmin Pizza',
                price: 200,
                category: 'main'
            });

        expect(res.status).toBe(201);
        expect(res.body.name).toBe('SuperAdmin Pizza');
        expect(res.body.companyId).toBe(companyBId);

        // Verify Admin doesn't see SuperAdmin's Pizza for Otel B
        const adminRes = await request(app.getHttpServer())
            .get('/api/restaurants')
            .set('Authorization', `Bearer ${adminToken}`);

        const pruvaMenu = adminRes.body.find(r => r.id === restaurantId);
        expect(pruvaMenu.menuItems.some(i => i.name === 'SuperAdmin Pizza')).toBe(false);
    });
});
