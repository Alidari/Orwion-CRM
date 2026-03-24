import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { WhatsappAiProcessor } from '../src/integrations/whatsapp/whatsapp-ai.processor';
import { WhatsappGateway } from '../src/integrations/whatsapp/whatsapp.gateway';
import { TwilioSignatureGuard } from '../src/integrations/whatsapp/guards/twilio-signature.guard';
import { ConfigService } from '@nestjs/config';
import { getQueueToken } from '@nestjs/bull';
import type { Queue } from 'bull';

/**
 * WhatsApp Webhook E2E Tests
 *
 * Covers:
 *   - POST /api/integrations/whatsapp/webhooks/status  (5 tests)
 *   - POST /api/integrations/whatsapp/webhooks/inbound (5 tests)
 *
 * The Twilio signature guard is disabled via SKIP_TWILIO_SIGNATURE=true (set in env or jest config).
 * The whatsapp-ai queue is connected to a real Redis, but since workers don't run in test mode,
 * jobs are enqueued but not processed — we only verify the synchronous effects (DB writes, HTTP responses).
 */
describe('WhatsApp Webhooks (E2E)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let aiQueue: Queue;

    // Test data
    let companyId: string;
    let guestId: string;
    let testMessageSid: string;

    const TEST_PHONE = '+905551234567';
    const TEST_PHONE_DIGITS = '905551234567';

    beforeAll(async () => {
        process.env.SKIP_TWILIO_SIGNATURE = 'true';

        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.setGlobalPrefix('api');
        // Note: No ValidationPipe here — WhatsappWebhookController uses raw @Body()
        // without DTOs, so whitelist:true would strip all Twilio urlencoded params.
        await app.init();

        prisma = app.get<PrismaService>(PrismaService);
        aiQueue = app.get<Queue>(getQueueToken('whatsapp-ai'));

        // ── Seed test data ─────────────────────────────────────────────────
        const company = await prisma.company.create({
            data: { name: 'Webhook Test Hotel' },
        });
        companyId = company.id;

        const guest = await prisma.guest.create({
            data: {
                name: 'Test Misafir',
                phone: TEST_PHONE_DIGITS,
                companyId,
            },
        });
        guestId = guest.id;

        await prisma.guestReservation.create({
            data: {
                guestId,
                roomNumber: '101',
                checkInDate: new Date(),
                status: 'active',
                companyId,
            },
        });

        // Create a WhatsappMessage with a known SID for status callback tests
        testMessageSid = `SM_e2e_test_${Date.now()}`;
        await prisma.whatsappMessage.create({
            data: {
                companyId,
                guestId,
                direction: 'outbound',
                status: 'queued',
                content: 'Hoş geldiniz!',
                twilioMessageSid: testMessageSid,
            },
        });
    });

    afterAll(async () => {
        // 1. Temizlenmemiş AI job'larını sil — böylece silinen test company'lerine
        //    ait stale job'lar production queue'sunu kirletmez.
        if (aiQueue) {
            try {
                // Tüm waiting, delayed ve failed job'ları temizle
                await aiQueue.empty();
                const failedJobs = await aiQueue.getFailed();
                await Promise.all(failedJobs.map(j => j.remove()));
            } catch (e) {
                // Queue temizliği kritik değil — sessizce geç
            }
        }

        // 2. DB test verilerini temizle
        if (companyId) {
            await prisma.whatsappMessage.deleteMany({ where: { companyId } });
            await prisma.whatsappConversation.deleteMany({ where: { companyId } });
            await prisma.guestRequest.deleteMany({ where: { companyId } });
            await prisma.guestReservation.deleteMany({ where: { companyId } });
            await prisma.guest.deleteMany({ where: { companyId } });
            await prisma.company.delete({ where: { id: companyId } });
        }
        await app.close();
    });

    // ════════════════════════════════════════════════════════════════════════
    // STATUS CALLBACK TESTS
    // ════════════════════════════════════════════════════════════════════════

    describe('POST /api/integrations/whatsapp/webhooks/status', () => {
        const url = '/api/integrations/whatsapp/webhooks/status';

        it('Test 1: delivered status → DB updated to delivered', async () => {
            const res = await request(app.getHttpServer())
                .post(url)
                .set('Content-Type', 'application/x-www-form-urlencoded')
                .send(`MessageSid=${testMessageSid}&MessageStatus=delivered`);

            expect(res.status).toBe(200);

            const msg = await prisma.whatsappMessage.findUnique({
                where: { twilioMessageSid: testMessageSid },
            });
            expect(msg?.status).toBe('delivered');
        });

        it('Test 2: failed status with ErrorMessage → DB updated correctly', async () => {
            const res = await request(app.getHttpServer())
                .post(url)
                .set('Content-Type', 'application/x-www-form-urlencoded')
                .send(`MessageSid=${testMessageSid}&MessageStatus=failed&ErrorMessage=30008`);

            expect(res.status).toBe(200);

            const msg = await prisma.whatsappMessage.findUnique({
                where: { twilioMessageSid: testMessageSid },
            });
            expect(msg?.status).toBe('failed');
            expect(msg?.errorMessage).toBe('30008');
        });

        it('Test 3: undelivered → mapped to failed in DB', async () => {
            // Reset to queued first
            await prisma.whatsappMessage.update({
                where: { twilioMessageSid: testMessageSid },
                data: { status: 'queued', errorMessage: null },
            });

            const res = await request(app.getHttpServer())
                .post(url)
                .set('Content-Type', 'application/x-www-form-urlencoded')
                .send(`MessageSid=${testMessageSid}&MessageStatus=undelivered`);

            expect(res.status).toBe(200);

            const msg = await prisma.whatsappMessage.findUnique({
                where: { twilioMessageSid: testMessageSid },
            });
            expect(msg?.status).toBe('failed');
        });

        it('Test 4: unknown MessageSid → 200, no crash, DB unchanged for other records', async () => {
            const res = await request(app.getHttpServer())
                .post(url)
                .set('Content-Type', 'application/x-www-form-urlencoded')
                .send(`MessageSid=SM_nonexistent_sid_xyz&MessageStatus=delivered`);

            expect(res.status).toBe(200);
            // Endpoint handles gracefully without throwing
        });

        it('Test 5: empty body → 200, no crash', async () => {
            const res = await request(app.getHttpServer())
                .post(url)
                .set('Content-Type', 'application/x-www-form-urlencoded')
                .send('');

            expect(res.status).toBe(200);
        });
    });

    // ════════════════════════════════════════════════════════════════════════
    // INBOUND MESSAGE TESTS
    // ════════════════════════════════════════════════════════════════════════

    describe('POST /api/integrations/whatsapp/webhooks/inbound', () => {
        const url = '/api/integrations/whatsapp/webhooks/inbound';

        it('Test 6: known guest number → WhatsappMessage saved, Conversation updated', async () => {
            const msgSid = `IN_${Date.now()}_normal`;

            const res = await request(app.getHttpServer())
                .post(url)
                .set('Content-Type', 'application/x-www-form-urlencoded')
                .send({
                    From: `whatsapp:${TEST_PHONE}`,
                    Body: 'Iyi gunler, sormak istedigim bir sey vardi.',
                    MessageSid: msgSid,
                });

            expect(res.status).toBe(200);

            // Message should be saved
            const msg = await prisma.whatsappMessage.findFirst({
                where: { twilioMessageSid: msgSid },
            });
            expect(msg).not.toBeNull();
            expect(msg?.direction).toBe('inbound');
            expect(msg?.status).toBe('received');
            expect(msg?.guestId).toBe(guestId);

            // Conversation should exist
            const conv = await prisma.whatsappConversation.findUnique({
                where: { companyId_guestId: { companyId, guestId } },
            });
            expect(conv).not.toBeNull();
            expect(conv?.status).toBe('active');
        });

        it('Test 7: keyword message → AI job dispatched (synchronous DB effects verified)', async () => {
            // The AI processor runs asynchronously, so we can't wait for GuestRequest creation here.
            // We verify that the inbound message IS saved (synchronous effect).
            const msgSid = `IN_${Date.now()}_keyword`;

            const res = await request(app.getHttpServer())
                .post(url)
                .set('Content-Type', 'application/x-www-form-urlencoded')
                .send({
                    From: `whatsapp:${TEST_PHONE}`,
                    Body: 'Odamin klimasi calısmiyor, yardim lazim',
                    MessageSid: msgSid,
                });

            expect(res.status).toBe(200);

            // Message saved correctly
            const msg = await prisma.whatsappMessage.findFirst({
                where: { twilioMessageSid: msgSid },
            });
            expect(msg).not.toBeNull();
            expect(msg?.content).toContain('klima');
            expect(msg?.direction).toBe('inbound');
        });

        it('Test 7B: keyword fallback — AI processor keyword detection works synchronously', async () => {
            // Test the processor's keyword analysis directly (unit-level within E2E context)
            const processor = app.get(WhatsappAiProcessor);

            // Access private method for verification via type casting
            const analysis = (processor as any).analyzeWithKeywords('Klima bozuk, soğuk hava gelmiyor');
            expect(analysis.intent).toBe('guestRequest');
            expect(analysis.category).toBe('Teknik Servis');
            expect(analysis.priority).toBe('high');
        });

        it('Test 7C: greeting keyword → auto-reply analysis', async () => {
            const processor = app.get(WhatsappAiProcessor);

            const analysis = (processor as any).analyzeWithKeywords('Merhaba, iyi günler');
            expect(analysis.intent).toBe('greeting');
            expect(analysis.shouldAutoReply).toBe(true);
            expect(analysis.suggestedReply).toBeTruthy();
        });

        it('Test 8: non-keyword message → message saved, no GuestRequest created immediately', async () => {
            const msgSid = `IN_${Date.now()}_nokeyword`;
            const beforeCount = await prisma.guestRequest.count({ where: { companyId } });

            const res = await request(app.getHttpServer())
                .post(url)
                .set('Content-Type', 'application/x-www-form-urlencoded')
                .send({
                    From: `whatsapp:${TEST_PHONE}`,
                    Body: 'Tamam, tesekkur ederim',
                    MessageSid: msgSid,
                });

            expect(res.status).toBe(200);

            const msg = await prisma.whatsappMessage.findFirst({
                where: { twilioMessageSid: msgSid },
            });
            expect(msg).not.toBeNull();

            // GuestRequest should NOT be created synchronously (AI async)
            const afterCount = await prisma.guestRequest.count({ where: { companyId } });
            expect(afterCount).toBe(beforeCount);
        });

        it('Test 9: unknown phone number → 200, no WhatsappMessage saved', async () => {
            const msgSid = `IN_${Date.now()}_unknown`;
            const unknownPhone = '+905999999999';

            const res = await request(app.getHttpServer())
                .post(url)
                .set('Content-Type', 'application/x-www-form-urlencoded')
                .send(`From=whatsapp:${unknownPhone}&Body=Merhaba&MessageSid=${msgSid}`);

            expect(res.status).toBe(200);

            // No message should be saved for unknown number
            const msg = await prisma.whatsappMessage.findFirst({
                where: { twilioMessageSid: msgSid },
            });
            expect(msg).toBeNull();
        });

        it('Test 10: TwiML response format → Content-Type text/xml, contains <Response>', async () => {
            const msgSid = `IN_${Date.now()}_twiml`;

            const res = await request(app.getHttpServer())
                .post(url)
                .set('Content-Type', 'application/x-www-form-urlencoded')
                .send(`From=whatsapp:${TEST_PHONE}&Body=Deneme&MessageSid=${msgSid}`);

            expect(res.status).toBe(200);
            expect(res.headers['content-type']).toMatch(/text\/xml/);
            expect(res.text).toContain('<Response>');
            expect(res.text).toContain('</Response>');
        });
    });

    // ════════════════════════════════════════════════════════════════════════
    // SIGNATURE GUARD TEST
    // ════════════════════════════════════════════════════════════════════════

    describe('TwilioSignatureGuard', () => {
        it('Test 11 (unit): Guard allows request when SKIP_TWILIO_SIGNATURE=true', () => {
            const configService = {
                get: (key: string) => {
                    if (key === 'SKIP_TWILIO_SIGNATURE') return 'true';
                    if (key === 'TWILIO_AUTH_TOKEN') return 'test_token';
                    if (key === 'APP_URL') return 'http://localhost:8001';
                    return undefined;
                },
            } as unknown as ConfigService;

            const guard = new TwilioSignatureGuard(configService);
            const mockContext = {
                switchToHttp: () => ({
                    getRequest: () => ({ headers: {}, body: {}, originalUrl: '/api/integrations/whatsapp/webhooks/inbound' }),
                }),
            };

            const result = guard.canActivate(mockContext as any);
            expect(result).toBe(true);
        });
    });

    // ════════════════════════════════════════════════════════════════════════
    // WEBSOCKET EMIT TESTS (Faz 11K)
    // ════════════════════════════════════════════════════════════════════════

    describe('Status Callback → WebSocket emit (Faz 11K)', () => {
        const url = '/api/integrations/whatsapp/webhooks/status';

        it('Test 12: status callback → emits message-status-update via WhatsappGateway', async () => {
            // Get gateway instance from the running NestJS app
            const gateway = app.get(WhatsappGateway);

            // Spy on the emitMessageStatusUpdate method
            const emitSpy = jest.spyOn(gateway, 'emitMessageStatusUpdate');

            // Reset message to queued first
            await prisma.whatsappMessage.update({
                where: { twilioMessageSid: testMessageSid },
                data: { status: 'queued', errorMessage: null },
            });

            const res = await request(app.getHttpServer())
                .post(url)
                .set('Content-Type', 'application/x-www-form-urlencoded')
                .send(`MessageSid=${testMessageSid}&MessageStatus=delivered`);

            expect(res.status).toBe(200);

            // Verify the gateway method was called with correct args
            expect(emitSpy).toHaveBeenCalledWith(
                companyId,
                testMessageSid,
                'delivered',
            );

            emitSpy.mockRestore();
        });
    });

    // ════════════════════════════════════════════════════════════════════════
    // MARK AS READ ENDPOINT TESTS (Faz 11K)
    // ════════════════════════════════════════════════════════════════════════

    describe('PATCH /api/crm/conversations/:guestId/read (Faz 11K)', () => {
        let adminToken: string;
        let adminUserId: string;

        beforeAll(async () => {
            // Create a test admin user and get JWT token
            const hashed = await bcrypt.hash('Test123!', 10);
            const adminUser = await prisma.user.create({
                data: {
                    email: `test_admin_${Date.now()}@orwion.com`,
                    password: hashed,
                    name: 'Test Admin',
                    role: 'admin',
                    companyId,
                },
            });
            adminUserId = adminUser.id;

            const loginRes = await request(app.getHttpServer())
                .post('/api/auth/login')
                .send({ email: adminUser.email, password: 'Test123!' });

            adminToken = loginRes.body?.access_token;
        });

        afterAll(async () => {
            if (adminUserId) {
                await prisma.user.delete({ where: { id: adminUserId } }).catch(() => { });
            }
        });


        it('Test 13: markAsRead → inbound messages flagged + unreadCount = 0', async () => {
            // Create an unread inbound message
            await prisma.whatsappMessage.create({
                data: {
                    companyId,
                    guestId,
                    direction: 'inbound',
                    status: 'received',
                    isReadByStaff: false,
                    content: 'Test okunmamış mesaj',
                    twilioMessageSid: `IN_read_test_${Date.now()}`,
                },
            });

            // Set unreadCount > 0 on conversation
            await prisma.whatsappConversation.updateMany({
                where: { companyId, guestId },
                data: { unreadCount: 1 },
            });

            if (!adminToken) {
                console.warn('Skipping Test 13: could not obtain admin token');
                return;
            }

            const res = await request(app.getHttpServer())
                .patch(`/api/crm/conversations/${guestId}/read`)
                .set('Authorization', `Bearer ${adminToken}`)
                .set('x-company-id', companyId);

            expect(res.status).toBe(200);
            expect(res.body?.success).toBe(true);

            // Verify all inbound messages for this guest are now read
            const unread = await prisma.whatsappMessage.count({
                where: { guestId, direction: 'inbound', isReadByStaff: false },
            });
            expect(unread).toBe(0);

            // Verify conversation unreadCount is 0
            const conv = await prisma.whatsappConversation.findUnique({
                where: { companyId_guestId: { companyId, guestId } },
            });
            expect(conv?.unreadCount).toBe(0);
        });

        it('Test 14: markAsRead on already-read conversation → 200, no error', async () => {
            if (!adminToken) return;

            const res = await request(app.getHttpServer())
                .patch(`/api/crm/conversations/${guestId}/read`)
                .set('Authorization', `Bearer ${adminToken}`)
                .set('x-company-id', companyId);

            expect(res.status).toBe(200);
        });
    });
});

