import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('AuthController (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    const testEmail = `test-${Date.now()}@user.com`;
    const testPassword = 'password123';

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.setGlobalPrefix('api');
        app.useGlobalFilters(new HttpExceptionFilter());
        app.useGlobalPipes(new ValidationPipe({
            whitelist: true,
            transform: true,
        }));
        await app.init();

        prisma = app.get<PrismaService>(PrismaService);
    });

    afterAll(async () => {
        await app.close();
    });

    it('/api/auth/register (POST) - Register a new user', () => {
        return request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: testEmail,
                password: testPassword,
                name: 'Test User',
                role: 'customer',
            })
            .expect(201)
            .then((response) => {
                expect(response.body.access_token).toBeDefined();
                expect(response.body.user.email).toBe(testEmail);
            });
    });

    it('/api/auth/register (POST) - Error on duplicate email (Test Exception Filter)', () => {
        return request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: testEmail,
                password: testPassword,
                name: 'Duplicate User',
                role: 'customer',
            })
            .expect(409)
            .then((response) => {
                expect(response.body.message).toBe('Bu kayıt zaten mevcut.');
                expect(response.body.detail).toContain('email');
            });
    });

    it('/api/auth/login (POST) - Login with valid credentials', () => {
        return request(app.getHttpServer())
            .post('/api/auth/login')
            .send({
                email: testEmail,
                password: testPassword,
            })
            .expect(201)
            .then((response) => {
                expect(response.body.access_token).toBeDefined();
            });
    });

    it('/api/auth/login (POST) - Error with invalid credentials', () => {
        return request(app.getHttpServer())
            .post('/api/auth/login')
            .send({
                email: testEmail,
                password: 'wrongpassword',
            })
            .expect(401);
    });

    it('/api/auth/me (GET) - Get current user profile', async () => {
        const loginRes = await request(app.getHttpServer())
            .post('/api/auth/login')
            .send({
                email: testEmail,
                password: testPassword,
            });

        const token = loginRes.body.access_token;

        return request(app.getHttpServer())
            .get('/api/auth/me')
            .set('Authorization', `Bearer ${token}`)
            .expect(200)
            .then((response) => {
                expect(response.body.email).toBe(testEmail);
                expect(response.body.name).toBe('Test User');
            });
    });
});
