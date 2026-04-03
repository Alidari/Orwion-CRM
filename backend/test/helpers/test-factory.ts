import { PrismaService } from '../../src/prisma/prisma.service';
import { INestApplication } from '@nestjs/common';
import { registerAndGetToken } from './auth-helper';

/**
 * Factory functions for creating test data.
 * All created entities use unique names with timestamps to avoid collisions.
 */
export class TestFactory {
    /**
     * Create a company and return its id
     */
    static async createCompany(
        prisma: PrismaService,
        overrides: Record<string, any> = {},
    ): Promise<{ id: string; name: string }> {
        const company = await prisma.company.create({
            data: {
                name: `Test Hotel ${Date.now()}`,
                type: 'hotel',
                ...overrides,
            },
        });
        return { id: company.id, name: company.name };
    }

    /**
     * Create an admin user for a company and return the token
     */
    static async createAdminWithToken(
        app: INestApplication,
        companyId: string,
    ): Promise<{ token: string; userId: string }> {
        return registerAndGetToken(app, {
            role: 'admin',
            companyId,
        });
    }

    /**
     * Create a technician for a company and return the token
     */
    static async createTechnicianWithToken(
        app: INestApplication,
        companyId: string,
    ): Promise<{ token: string; userId: string }> {
        return registerAndGetToken(app, {
            role: 'technician',
            companyId,
        });
    }

    /**
     * Create a guest with an active reservation
     */
    static async createGuestWithReservation(
        prisma: PrismaService,
        companyId: string,
        overrides: Record<string, any> = {},
    ): Promise<{ guestId: string; reservationId: string; roomNumber: string }> {
        const roomNumber = overrides.roomNumber ?? `${Math.floor(100 + Math.random() * 900)}`;

        const guest = await prisma.guest.create({
            data: {
                name: overrides.name ?? `Test Guest ${Date.now()}`,
                companyId,
            },
        });

        const reservation = await prisma.guestReservation.create({
            data: {
                guestId: guest.id,
                roomNumber,
                checkInDate: new Date(),
                status: 'active',
                companyId,
            },
        });

        return {
            guestId: guest.id,
            reservationId: reservation.id,
            roomNumber,
        };
    }

    /**
     * Create a guest request
     */
    static async createGuestRequest(
        prisma: PrismaService,
        companyId: string,
        overrides: Record<string, any> = {},
    ) {
        return prisma.guestRequest.create({
            data: {
                guestName: 'Test Guest',
                roomNumber: '101',
                originalMessage: 'Test request',
                department: 'front-desk',
                companyId,
                ...overrides,
            },
        });
    }

    /**
     * Create a ticket
     */
    static async createTicket(
        prisma: PrismaService,
        companyId: string,
        createdById: string,
        overrides: Record<string, any> = {},
    ) {
        return prisma.ticket.create({
            data: {
                title: `Test Ticket ${Date.now()}`,
                description: 'Test description',
                priority: 'medium',
                companyId,
                createdById,
                ...overrides,
            },
        });
    }

    /**
     * Cleanup helper — deletes entities for a given companyId
     */
    static async cleanupCompany(prisma: PrismaService, companyId: string) {
        try {
            await prisma.guestRequest.deleteMany({ where: { companyId } });
            await prisma.guestReservation.deleteMany({ where: { companyId } });
            await prisma.guest.deleteMany({ where: { companyId } });
            await prisma.ticket.deleteMany({ where: { companyId } });
            await prisma.notification.deleteMany({
                where: { user: { companyId } },
            });
            await prisma.user.deleteMany({ where: { companyId } });
            await prisma.company.delete({ where: { id: companyId } });
        } catch (e) {
            console.warn(`Cleanup for company ${companyId} failed:`, e.message);
        }
    }
}
