import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './helpers/test-app';
import { TestFactory } from './helpers/test-factory';
import { authRequest, registerAndGetToken } from './helpers/auth-helper';
import request from 'supertest';


describe('ProposalModule (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let adminToken: string;
    let companyId: string;
    let userId: string;
    let proposalId: string;

    beforeAll(async () => {
        ({ app, prisma } = await createTestApp());

        const company = await TestFactory.createCompany(prisma);
        companyId = company.id;

        const admin = await TestFactory.createAdminWithToken(app, companyId);
        adminToken = admin.token;
        userId = admin.userId;
    });

    afterAll(async () => {
        // Clean proposals first
        if (proposalId) {
            try {
                await prisma.proposal.deleteMany({ where: { companyId } });
            } catch (e) { }
        }
        await TestFactory.cleanupCompany(prisma, companyId);
        await app.close();
    });

    it('POST /api/proposals - create a proposal with line items', async () => {
        const api = authRequest(app, adminToken);

        const res = await api.post('/api/proposals', {
            title: 'Network Infrastructure Proposal',
            companyId,
            lineItems: JSON.stringify([
                { description: 'Network Setup', quantity: 1, unitPrice: 5000, itemType: 'service' },
                { description: 'Cisco Switch', quantity: 2, unitPrice: 1500, itemType: 'product' },
            ]),
            discountPercent: 10,
            taxPercent: 20,
            notes: 'Test proposal',
        });

        expect(res.status).toBe(201);
        expect(res.body.id).toBeDefined();
        expect(res.body.title).toBe('Network Infrastructure Proposal');
        proposalId = res.body.id;
    });

    it('GET /api/proposals - list proposals', async () => {
        const api = authRequest(app, adminToken);
        const res = await api.get('/api/proposals');

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBeGreaterThan(0);
    });

    it('GET /api/proposals/:id - get single proposal', async () => {
        const api = authRequest(app, adminToken);
        const res = await api.get(`/api/proposals/${proposalId}`);

        expect(res.status).toBe(200);
        expect(res.body.id).toBe(proposalId);
        expect(res.body.title).toBe('Network Infrastructure Proposal');
    });

    it('PATCH /api/proposals/:id - update proposal status', async () => {
        const api = authRequest(app, adminToken);
        const res = await api.patch(`/api/proposals/${proposalId}`, {
            status: 'sent',
        });

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('sent');
    });

    it('PATCH /api/proposals/:id - update title and notes', async () => {
        const api = authRequest(app, adminToken);
        const res = await api.patch(`/api/proposals/${proposalId}`, {
            title: 'Updated Proposal Title',
            notes: 'Updated notes',
        });

        expect(res.status).toBe(200);
        expect(res.body.title).toBe('Updated Proposal Title');
    });

    it('DELETE /api/proposals/:id - delete proposal', async () => {
        const api = authRequest(app, adminToken);

        // Create a throwaway proposal to delete
        const createRes = await api.post('/api/proposals', {
            title: 'To Be Deleted',
            companyId,
            lineItems: JSON.stringify([
                { description: 'Item', quantity: 1, unitPrice: 100, itemType: 'service' },
            ]),
        });

        const deleteRes = await api.delete(`/api/proposals/${createRes.body.id}`);
        expect(deleteRes.status).toBe(200);
    });

    it('GET /api/proposals - 401 without token', async () => {
        await request(app.getHttpServer())
            .get('/api/proposals')
            .expect(401);
    });
});
