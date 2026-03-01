import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('SurveysModule (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let adminToken: string;
    let companyId: string;
    let surveyId: string;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.setGlobalPrefix('api');
        app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
        await app.init();

        prisma = app.get<PrismaService>(PrismaService);

        // 1. Şirket oluştur
        const comp = await prisma.company.create({
            data: { name: `Survey Test Hotel ${Date.now()}` }
        });
        companyId = comp.id;

        // 2. Admin kullanıcısı oluştur
        const email = `survey-admin-${Date.now()}@test.com`;
        const res = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email,
                password: 'password123',
                name: 'Survey Admin',
                role: 'admin',
                companyId: companyId
            });

        // Register token döndürmüyorsa login ile al
        if (res.body.access_token) {
            adminToken = res.body.access_token;
        } else {
            const loginRes = await request(app.getHttpServer())
                .post('/api/auth/login')
                .send({ email, password: 'password123' });
            adminToken = loginRes.body.access_token;
        }
    });

    afterAll(async () => {
        await app.close();
    });

    it('/api/surveys (POST) - Yeni Anket Oluşturma', () => {
        return request(app.getHttpServer())
            .post('/api/surveys')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                title: 'Misafir Memnuniyet Anketi',
                description: 'Konaklamanız hakkında',
                isActive: true,
                questions: [
                    {
                        text: 'Genel Puanınız',
                        type: 'rating',
                        order: 0
                    },
                    {
                        text: 'Önerileriniz',
                        type: 'text',
                        order: 1
                    }
                ]
            })
            .expect(201)
            .then((res) => {
                expect(res.body.id).toBeDefined();
                expect(res.body.title).toBe('Misafir Memnuniyet Anketi');
                expect(res.body.questions.length).toBe(2);
                surveyId = res.body.id;
            });
    });

    it('/api/surveys (GET) - Anketleri Listeleme', () => {
        return request(app.getHttpServer())
            .get('/api/surveys')
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200)
            .then((res) => {
                expect(Array.isArray(res.body)).toBe(true);
                expect(res.body.length).toBeGreaterThanOrEqual(1);
                // company filter check
                const ourSurvey = res.body.find((s: any) => s.id === surveyId);
                expect(ourSurvey).toBeDefined();
                expect(ourSurvey._count.responses).toBeDefined();
            });
    });

    it('/api/surveys/active/:companyId (GET) - Aktif Anketleri Getirme', () => {
        return request(app.getHttpServer())
            .get(`/api/surveys/active/${companyId}`)
            .expect(200)
            .then((res) => {
                expect(Array.isArray(res.body)).toBe(true);
                const activeSurvey = res.body.find((s: any) => s.id === surveyId);
                expect(activeSurvey).toBeDefined();
                expect(activeSurvey.isActive).toBe(true);
            });
    });

    it('/api/surveys/submit (POST) - Anketi Yanıtlama', async () => {
        // Find questions to answer
        const surveyQuery = await request(app.getHttpServer())
            .get(`/api/surveys/${surveyId}`)
            .set('Authorization', `Bearer ${adminToken}`);

        const qRating = surveyQuery.body.questions.find((q: any) => q.type === 'rating');
        const qText = surveyQuery.body.questions.find((q: any) => q.type === 'text');

        return request(app.getHttpServer())
            .post('/api/surveys/submit')
            .send({
                surveyId,
                roomNumber: '101',
                responses: [
                    { questionId: qRating.id, rating: 5 },
                    { questionId: qText.id, textAnswer: 'Her şey harikaydı.' }
                ]
            })
            .expect(201)
            .then((res) => {
                expect(res.body.count).toBe(2);
            });
    });

    it('/api/surveys/:id/stats (GET) - Anket İstatistiklerini Getirme', () => {
        return request(app.getHttpServer())
            .get(`/api/surveys/${surveyId}/stats`)
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200)
            .then((res) => {
                expect(res.body.surveyTitle).toBe('Misafir Memnuniyet Anketi');
                expect(res.body.stats).toBeDefined();
                expect(Array.isArray(res.body.stats)).toBe(true);

                // İstatistikleri doğrula
                const ratingStat = res.body.stats.find((s: any) => s.type === 'rating');
                expect(ratingStat.average).toBeGreaterThan(0);
                expect(ratingStat.distribution['5']).toBeDefined();

                const textStat = res.body.stats.find((s: any) => s.type === 'text');
                expect(textStat.answers).toContain('Her şey harikaydı.');
            });
    });
});
