import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class ReportsService {
    constructor(private prisma: PrismaService) { }

    async getTicketStats(user: any) {
        const where: any = {};
        TenantHelper.applyCompanyFilter(where, user);

        const stats = await this.prisma.ticket.groupBy({
            by: ['status'],
            where,
            _count: {
                id: true,
            },
        });

        // Map to Recharts friendly format
        return stats.map(s => ({
            name: this.getTicketStatusLabel(s.status),
            value: s._count.id,
            status: s.status,
        }));
    }

    async getGuestRequestStats(user: any) {
        const where: any = {};
        TenantHelper.applyCompanyFilter(where, user);

        const stats = await this.prisma.guestRequest.groupBy({
            by: ['department'],
            where,
            _count: {
                id: true,
            },
        });

        return stats.map(s => ({
            name: s.department,
            value: s._count.id,
        }));
    }

    async getMonthlyActivity(user: any) {
        const where: any = {};
        TenantHelper.applyCompanyFilter(where, user);

        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        sixMonthsAgo.setDate(1);

        const [tickets, requests] = await Promise.all([
            this.prisma.ticket.findMany({
                where: { ...where, createdAt: { gte: sixMonthsAgo } },
                select: { createdAt: true }
            }),
            this.prisma.guestRequest.findMany({
                where: { ...where, createdAt: { gte: sixMonthsAgo } },
                select: { createdAt: true }
            })
        ]);

        const months: string[] = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            months.push(d.toLocaleString('tr-TR', { month: 'short' }));
        }

        const data = months.map(m => ({ name: m, ticket: 0, request: 0 }));

        tickets.forEach(t => {
            const m = t.createdAt.toLocaleString('tr-TR', { month: 'short' });
            const monthData = data.find(d => d.name === m);
            if (monthData) monthData.ticket++;
        });

        requests.forEach(r => {
            const m = r.createdAt.toLocaleString('tr-TR', { month: 'short' });
            const monthData = data.find(d => d.name === m);
            if (monthData) monthData.request++;
        });

        return data;
    }

    private getTicketStatusLabel(status: string) {
        const labels = {
            pending: 'Bekleyen',
            in_progress: 'Devam Eden',
            completed: 'Tamamlanan',
            cancelled: 'İptal',
        };
        return labels[status] || status;
    }
}
