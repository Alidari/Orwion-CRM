import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DemoSeedService } from './demo-seed.service';
import { NotificationGateway } from '../notification/notification.gateway';
import * as bcrypt from 'bcrypt';

export interface CreateDemoDto {
    hotelName: string;
    adminEmail: string;
    adminName: string;
    durationDays?: number;
}

@Injectable()
export class DemoService {
    private readonly logger = new Logger(DemoService.name);

    constructor(
        private prisma: PrismaService,
        private seedService: DemoSeedService,
        private gateway: NotificationGateway,
    ) { }

    async createDemo(dto: CreateDemoDto) {
        const { hotelName, adminEmail, adminName, durationDays = 14 } = dto;

        const demoExpiresAt = new Date();
        demoExpiresAt.setDate(demoExpiresAt.getDate() + durationDays);

        // 1. Create demo company
        const company = await this.prisma.company.create({
            data: {
                name: hotelName,
                type: 'hotel',
                isDemo: true,
                demoExpiresAt,
                contactPerson: adminName,
                email: adminEmail,
                address: 'Demo Caddesi No:1, İstanbul',
                phone: '+90 212 000 0000',
            },
        });

        // 2. Create admin user
        const rawPassword = 'Demo' + Math.floor(1000 + Math.random() * 9000) + '!';
        const hashedPassword = await bcrypt.hash(rawPassword, 10);

        const admin = await this.prisma.user.create({
            data: {
                name: adminName,
                email: adminEmail,
                password: hashedPassword,
                role: 'admin',
                companyId: company.id,
            },
        });

        // 3. Seed all demo data
        await this.seedService.seed(company.id, admin.id);

        this.logger.log(`Demo company created: ${company.id} — expires ${demoExpiresAt.toISOString()}`);

        return {
            companyId: company.id,
            adminEmail,
            adminPassword: rawPassword,
            expiresAt: demoExpiresAt,
            loginUrl: '/login',
        };
    }

    async cleanupDemo(companyId: string) {
        const company = await this.prisma.company.findUnique({ where: { id: companyId } });
        if (!company) throw new NotFoundException('Demo şirketi bulunamadı.');
        if (!company.isDemo) throw new NotFoundException('Bu şirket bir demo hesabı değil.');

        // Notify all connected users of this company BEFORE deleting data
        this.gateway.emitForceLogout(companyId, 'demo_deleted');

        // Small delay to ensure WS message is delivered before cascade delete
        await new Promise(resolve => setTimeout(resolve, 500));

        await this._cascadeDelete(companyId);
        this.logger.log(`Demo company cleaned up: ${companyId}`);
        return { deleted: true, companyId };
    }

    async expireDemo(companyId: string) {
        const company = await this.prisma.company.findUnique({ where: { id: companyId } });
        if (!company) throw new NotFoundException('Demo şirketi bulunamadı.');
        if (!company.isDemo) throw new NotFoundException('Bu şirket bir demo hesabı değil.');

        // Set expiry to now (past)
        await this.prisma.company.update({
            where: { id: companyId },
            data: { demoExpiresAt: new Date(Date.now() - 1000) },
        });

        // Kick all active sessions
        this.gateway.emitForceLogout(companyId, 'demo_expired');
        this.logger.log(`Demo company manually expired: ${companyId}`);
        return { expired: true, companyId };
    }

    async listDemos() {
        const demos = await this.prisma.company.findMany({
            where: { isDemo: true },
            include: { _count: { select: { users: true, tickets: true, guests: true } } },
            orderBy: { createdAt: 'desc' },
        });

        return demos.map(d => {
            const remainingMs = d.demoExpiresAt ? d.demoExpiresAt.getTime() - Date.now() : null;
            const remainingDays = remainingMs ? Math.ceil(remainingMs / 86400000) : null;
            return {
                id: d.id,
                name: d.name,
                email: d.email,
                contactPerson: d.contactPerson,
                demoExpiresAt: d.demoExpiresAt,
                remainingDays,
                isExpired: remainingDays !== null && remainingDays <= 0,
                userCount: d._count.users,
                ticketCount: d._count.tickets,
                guestCount: d._count.guests,
                createdAt: d.createdAt,
            };
        });
    }

    /** Called by CRON job to auto-cleanup expired demos */
    async cleanupExpiredDemos(): Promise<number> {
        const expired = await this.prisma.company.findMany({
            where: { isDemo: true, demoExpiresAt: { lt: new Date() } },
            select: { id: true, name: true },
        });

        for (const company of expired) {
            this.logger.log(`Auto-cleaning expired demo: ${company.name} (${company.id})`);
            await this._cascadeDelete(company.id);
        }

        return expired.length;
    }

    private async _cascadeDelete(companyId: string) {
        // Delete in correct dependency order (children before parents)
        await this.prisma.auditLog.deleteMany({ where: { companyId } });
        await this.prisma.notification.deleteMany({
            where: { user: { companyId } },
        });
        await this.prisma.surveyResponse.deleteMany({
            where: { survey: { companyId } },
        });
        await this.prisma.surveyQuestion.deleteMany({
            where: { survey: { companyId } },
        });
        await this.prisma.survey.deleteMany({ where: { companyId } });
        await this.prisma.serviceForm.deleteMany({ where: { companyId } });
        await this.prisma.ticket.deleteMany({ where: { companyId } });
        await this.prisma.guestRequest.deleteMany({ where: { companyId } });
        await this.prisma.whatsappMessage.deleteMany({ where: { companyId } });
        await this.prisma.whatsappConversation.deleteMany({ where: { companyId } });
        await this.prisma.reservation.deleteMany({ where: { companyId } });
        await this.prisma.review.deleteMany({ where: { companyId } });
        await this.prisma.proposal.deleteMany({ where: { companyId } });
        await this.prisma.barStock.deleteMany({
            where: { bar: { companyId } },
        });
        await this.prisma.bar.deleteMany({ where: { companyId } });
        await this.prisma.department.deleteMany({ where: { companyId } });
        await this.prisma.inventoryItem.deleteMany({ where: { companyId } });
        await this.prisma.asset.deleteMany({ where: { companyId } });
        await this.prisma.menuItem.deleteMany({ where: { companyId } });
        await this.prisma.guest.deleteMany({ where: { companyId } });
        await this.prisma.user.deleteMany({ where: { companyId } });
        await this.prisma.company.delete({ where: { id: companyId } });
    }
}
