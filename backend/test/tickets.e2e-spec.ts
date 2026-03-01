import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('TicketModule (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let adminToken: string;
    let customerToken: string;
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

        // 1. Create a company
        const comp = await prisma.company.create({
            data: { name: 'E2E Tickets Inc', email: 'tickets@e2e.com' }
        });
        companyId = comp.id;

        // 2. Register Admin
        const adminReg = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: `admin-ticket-${Date.now()}@test.com`,
                password: 'password123',
                name: 'Ticket Admin',
                role: 'admin',
                companyId: companyId,
            });
        adminToken = adminReg.body.access_token;

        // 3. Register Customer tied to company
        const customerReg = await request(app.getHttpServer())
            .post('/api/auth/register')
            .send({
                email: `customer-ticket-${Date.now()}@test.com`,
                password: 'password123',
                name: 'Ticket Customer',
                role: 'customer',
                companyId: companyId,
            });
        customerToken = customerReg.body.access_token;
    });

    afterAll(async () => {
        await app.close();
    });

    it('/api/tickets (POST) - Create a ticket as customer', () => {
        return request(app.getHttpServer())
            .post('/api/tickets')
            .set('Authorization', `Bearer ${customerToken}`)
            .send({
                title: 'Internet is down',
                description: 'We cannot connect to the wifi',
                priority: 'high',
                companyId: companyId,
            })
            .expect(201)
            .then((res) => {
                expect(res.body.title).toBe('Internet is down');
                expect(res.body.status).toBe('pending');
            });
    });

    it('/api/tickets (GET) - Admin should see all tickets', () => {
        return request(app.getHttpServer())
            .get('/api/tickets')
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200)
            .then((res) => {
                expect(Array.isArray(res.body)).toBe(true);
                expect(res.body.length).toBeGreaterThan(0);
            });
    });

    it('/api/tickets (GET) - Customer should only see their tickets', async () => {
        const otherComp = await prisma.company.create({ data: { name: 'Other Corp' } });
        const admin = await prisma.user.findFirst({ where: { role: 'admin' } });
        await prisma.ticket.create({
            data: {
                title: 'Other Ticket',
                description: 'Secret',
                companyId: otherComp.id,
                createdById: admin!.id
            }
        });

        return request(app.getHttpServer())
            .get('/api/tickets')
            .set('Authorization', `Bearer ${customerToken}`)
            .expect(200)
            .then((res) => {
                const otherTicket = res.body.find(t => t.title === 'Other Ticket');
                expect(otherTicket).toBeUndefined();
            });
    });
});
