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

    async getDepartmentPerformance(user: any) {
        const where: any = {};
        TenantHelper.applyCompanyFilter(where, user);

        const stats = await this.prisma.guestRequest.groupBy({
            by: ['department'],
            where,
            _count: { id: true },
        });

        // Calculate average resolution time per department using resolvedAt - createdAt
        const resolved = await this.prisma.guestRequest.findMany({
            where: { ...where, resolvedAt: { not: null } },
            select: { department: true, createdAt: true, resolvedAt: true },
        });

        const avgByDept: Record<string, { sum: number; count: number }> = {};
        resolved.forEach(r => {
            if (!r.resolvedAt) return;
            const diffHours = (r.resolvedAt.getTime() - r.createdAt.getTime()) / 3600000;
            if (!avgByDept[r.department]) avgByDept[r.department] = { sum: 0, count: 0 };
            avgByDept[r.department].sum += diffHours;
            avgByDept[r.department].count++;
        });

        return stats.map(s => ({
            name: s.department,
            totalRequests: s._count.id,
            avgResolutionHours: avgByDept[s.department]
                ? Math.round((avgByDept[s.department].sum / avgByDept[s.department].count) * 10) / 10
                : null,
        }));
    }

    async getResolutionTimeStats(user: any) {
        const where: any = { status: 'completed', resolvedAt: { not: null } };
        TenantHelper.applyCompanyFilter(where, user);

        const tickets = await this.prisma.ticket.findMany({
            where,
            select: { createdAt: true, resolvedAt: true },
        });

        const buckets = [
            { label: '< 2 saat', min: 0, max: 120, count: 0 },
            { label: '2 - 8 saat', min: 120, max: 480, count: 0 },
            { label: '8 - 24 saat', min: 480, max: 1440, count: 0 },
            { label: '> 24 saat', min: 1440, max: Infinity, count: 0 },
        ];

        tickets.forEach(t => {
            if (!t.resolvedAt) return;
            const diffMinutes = Math.floor(
                (t.resolvedAt.getTime() - t.createdAt.getTime()) / 60000,
            );
            const bucket = buckets.find(b => diffMinutes >= b.min && diffMinutes < b.max);
            if (bucket) bucket.count++;
        });

        return buckets.map(({ label, count }) => ({ name: label, value: count }));
    }

    async getExportData(user: any, type: 'tickets' | 'requests') {
        const where: any = {};
        TenantHelper.applyCompanyFilter(where, user);

        if (type === 'tickets') {
            const tickets = await this.prisma.ticket.findMany({
                where,
                select: {
                    id: true,
                    title: true,
                    status: true,
                    priority: true,
                    createdAt: true,
                    resolvedAt: true,
                    resolutionNotes: true,
                },
                orderBy: { createdAt: 'desc' },
                take: 1000,
            });
            return tickets.map(t => ({
                ID: t.id,
                Başlık: t.title,
                Durum: this.getTicketStatusLabel(t.status),
                Öncelik: t.priority,
                OluşturmaTarihi: t.createdAt.toISOString().split('T')[0],
                ÇözümTarihi: t.resolvedAt ? t.resolvedAt.toISOString().split('T')[0] : '',
                ÇözümNotu: t.resolutionNotes || '',
            }));
        }

        const requests = await this.prisma.guestRequest.findMany({
            where,
            select: {
                id: true,
                guestName: true,
                roomNumber: true,
                department: true,
                status: true,
                priority: true,
                originalMessage: true,
                createdAt: true,
                resolvedAt: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 1000,
        });
        return requests.map(r => ({
            ID: r.id,
            Misafir: r.guestName,
            Oda: r.roomNumber,
            Departman: r.department,
            Durum: r.status,
            Öncelik: r.priority,
            İstek: r.originalMessage,
            Tarih: r.createdAt.toISOString().split('T')[0],
            ÇözümTarihi: r.resolvedAt ? r.resolvedAt.toISOString().split('T')[0] : '',
        }));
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
