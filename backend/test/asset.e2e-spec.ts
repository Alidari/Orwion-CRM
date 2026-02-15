import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as _request from 'supertest';
import { AppModule } from '../src/app.module';

const request = (_request as any).default || _request;

describe('AssetController (e2e)', () => {
    let app: INestApplication;
    let authToken: string;
    let createdAssetId: string;
    let companyId: string;

    const testAsset = {
        name: 'Test Laptop',
        serialNumber: 'SN123456',
        category: 'network',
        installationDate: new Date().toISOString(),
        warrantyMonths: 24,
        description: 'Test asset description',
        barcode: 'BAR123'
    };

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.setGlobalPrefix('api');
        app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
        await app.init();

        // 1. Login to get token
        const loginRes = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: `admin-${Date.now()}@test.com`,
                password: 'password123',
                name: 'Admin User',
                role: 'admin',
            });

        // Register endpoint returns { access_token, user }
        authToken = loginRes.body.access_token;

        // 2. Create a company locally for testing assets
        const companyRes = await request(app.getHttpServer())
            .post('/api/companies')
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                name: 'Asset Test Company',
                address: 'Test Address',
                phone: '1234567890',
                email: 'asset@test.com',
                taxNumber: '1111111111',
                contactPerson: 'Asset Contact'
            });

        companyId = companyRes.body.id;
    });

    afterAll(async () => {
        // Cleanup
        if (createdAssetId) {
            await request(app.getHttpServer())
                .delete(`/api/assets/${createdAssetId}`)
                .set('Authorization', `Bearer ${authToken}`);
        }
        if (companyId) {
            await request(app.getHttpServer())
                .delete(`/api/companies/${companyId}`)
                .set('Authorization', `Bearer ${authToken}`);
        }
        await app.close();
    });

    it('/api/assets (POST) - Create Asset with camelCase', async () => {
        const response = await request(app.getHttpServer())
            .post('/api/assets')
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                ...testAsset,
                companyId: companyId
            })
            .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.name).toBe(testAsset.name);
        expect(response.body.serialNumber).toBe(testAsset.serialNumber);
        expect(response.body.companyId).toBe(companyId); // Verify camelCase response

        createdAssetId = response.body.id;
    });

    it('/api/assets (GET) - Get All Assets', async () => {
        const response = await request(app.getHttpServer())
            .get('/api/assets')
            .set('Authorization', `Bearer ${authToken}`)
            .expect(200);

        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBeGreaterThan(0);

        // Verify response structure is camelCase
        const asset = response.body.find(a => a.id === createdAssetId);
        expect(asset).toBeDefined();
        expect(asset).toHaveProperty('serialNumber');
        expect(asset).toHaveProperty('warrantyMonths');
    });

    it('/api/assets/:id (PATCH) - Update Asset with camelCase', async () => {
        const updateData = {
            name: 'Updated Laptop',
            warrantyMonths: 36
        };

        const response = await request(app.getHttpServer())
            .patch(`/api/assets/${createdAssetId}`)
            .set('Authorization', `Bearer ${authToken}`)
            .send(updateData)
            .expect(200);

        expect(response.body.name).toBe(updateData.name);
        expect(response.body.warrantyMonths).toBe(updateData.warrantyMonths);
    });
});
