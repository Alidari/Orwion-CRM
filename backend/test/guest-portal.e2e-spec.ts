import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
const uuidv4 = () => 'test-uuid-' + Math.random();
// Mock uuid if direct import fails in jest environment or ensure transformIgnorePatterns

describe('Guest Portal (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let company: any;
    let guest: any;
    let authToken: string;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        prisma = app.get<PrismaService>(PrismaService);
        await app.init();

        // Setup test data
        company = await prisma.company.create({
            data: {
                id: uuidv4(),
                name: 'E2E Guest Hotel',
                address: 'Test Address',
                phone: '1234567890',
                email: 'guest@hotel.com',
                taxNumber: '1111111111',
                contactPerson: 'Manager',
            }
        });

        guest = await prisma.guest.create({
            data: {
                id: uuidv4(),
                name: 'E2E Guest',
                companyId: company.id,
            }
        });

        await prisma.guestReservation.create({
            data: {
                guestId: guest.id,
                roomNumber: '999',
                checkInDate: new Date(),
                status: 'active',
                companyId: company.id,
            }
        });
    });

    afterAll(async () => {
        await prisma.guestRequest.deleteMany({ where: { roomNumber: '999' } });
        await prisma.guestReservation.deleteMany({ where: { guestId: guest.id } });
        await prisma.guest.delete({ where: { id: guest.id } });
        await prisma.company.delete({ where: { id: company.id } });
        await app.close();
    });

    it('/auth/guest/login (POST) - Should login successfully', async () => {
        const response = await request(app.getHttpServer())
            .post('/auth/guest/login')
            .send({
                roomNumber: '999',
                lastName: 'Guest'
            })
            .expect(201);

        expect(response.body).toHaveProperty('access_token');
        expect(response.body.guest).toHaveProperty('roomNumber', '999');
        authToken = response.body.access_token;
    });

    it('/crm/requests (POST) - Guest should be able to create request', async () => {
        const response = await request(app.getHttpServer())
            .post('/crm/requests')
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                originalMessage: 'Need extra towels',
                department: 'housekeeping'
            });

        if (response.status !== 201) {
            console.error('Create Request Failed:', response.body);
        }
        expect(response.status).toBe(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.originalMessage).toBe('Need extra towels');
        expect(response.body.source).toBe('guest_portal');
        expect(response.body.roomNumber).toBe('999');
    });

    it('/crm/requests (GET) - Guest should see only their own requests', async () => {
        const response = await request(app.getHttpServer())
            .get('/crm/requests')
            .set('Authorization', `Bearer ${authToken}`);

        if (response.status !== 200) {
            console.error('Get Requests Failed:', response.body);
        }
        expect(response.status).toBe(200);

        // GuestRequestService might return { data: [], meta: {} } or simple []
        const data = response.body.data || response.body;
        expect(Array.isArray(data)).toBe(true);
        expect(data.length).toBeGreaterThan(0);
        data.forEach(req => {
            expect(req.roomNumber).toBe('999');
        });
    });
    it('/crm/requests (GET) - Technician should be able to access requests', async () => {
        const jwtService = app.get(JwtService);
        const technician = await prisma.user.create({
            data: {
                id: uuidv4(),
                email: `tech-${Date.now()}@hotel.com`,
                password: 'hashedpassword',
                name: 'Technician',
                role: 'technician',
                companyId: company.id
            }
        });

        const payload = { email: technician.email, sub: technician.id, role: technician.role, companyId: technician.companyId };
        const token = jwtService.sign(payload);

        await request(app.getHttpServer())
            .get('/crm/requests')
            .set('Authorization', `Bearer ${token}`)
            .expect(200);

        await prisma.user.delete({ where: { id: technician.id } });
    });
});
