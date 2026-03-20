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

    // Normalize inconsistent department names to canonical Turkish labels
    private normalizeDepartment(dept: string): string {
        const map: Record<string, string> = {
            'front-desk': 'Ön Büro',
            'front_desk': 'Ön Büro',
            'ön büro': 'Ön Büro',
            'technical': 'Teknik Servis',
            'teknik servis': 'Teknik Servis',
            'teknik': 'Teknik Servis',
            'housekeeping': 'Housekeeping',
            'hk': 'Housekeeping',
            'food-beverage': 'F&B',
            'food_beverage': 'F&B',
            'f&b': 'F&B',
            'spa': 'SPA',
            'it': 'Bilgi İşlem',
            'bilgi işlem': 'Bilgi İşlem',
            'rezervasyon': 'Rezervasyon',
            'şikayet': 'Şikayet',
            'genel': 'Genel',
        };
        return map[dept.toLowerCase()] || dept;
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

        // Group by normalized department name
        const merged: Record<string, { totalRequests: number; sum: number; count: number }> = {};

        stats.forEach(s => {
            const name = this.normalizeDepartment(s.department);
            if (!merged[name]) merged[name] = { totalRequests: 0, sum: 0, count: 0 };
            merged[name].totalRequests += s._count.id;
        });

        resolved.forEach(r => {
            if (!r.resolvedAt) return;
            const diffHours = Math.max(0, (r.resolvedAt.getTime() - r.createdAt.getTime()) / 3600000);
            const name = this.normalizeDepartment(r.department);
            if (!merged[name]) merged[name] = { totalRequests: 0, sum: 0, count: 0 };
            merged[name].sum += diffHours;
            merged[name].count++;
        });

        return Object.entries(merged).map(([name, data]) => ({
            name,
            totalRequests: data.totalRequests,
            avgResolutionHours: data.count > 0
                ? Math.round((data.sum / data.count) * 10) / 10
                : 0,
        }));
    }

    async getResolutionTimeStats(user: any) {
        const ticketWhere: any = { status: 'completed', resolvedAt: { not: null } };
        TenantHelper.applyCompanyFilter(ticketWhere, user);

        const requestWhere: any = { status: 'resolved', resolvedAt: { not: null } };
        TenantHelper.applyCompanyFilter(requestWhere, user);

        const [tickets, requests] = await Promise.all([
            this.prisma.ticket.findMany({
                where: ticketWhere,
                select: { createdAt: true, resolvedAt: true },
            }),
            this.prisma.guestRequest.findMany({
                where: requestWhere,
                select: { createdAt: true, resolvedAt: true },
            }),
        ]);

        const buckets = [
            { label: '< 2 saat', min: 0, max: 120, count: 0 },
            { label: '2 - 8 saat', min: 120, max: 480, count: 0 },
            { label: '8 - 24 saat', min: 480, max: 1440, count: 0 },
            { label: '> 24 saat', min: 1440, max: Infinity, count: 0 },
        ];

        const allItems = [...tickets, ...requests];
        allItems.forEach(t => {
            if (!t.resolvedAt) return;
            const diffMinutes = Math.max(0, Math.floor(
                (t.resolvedAt.getTime() - t.createdAt.getTime()) / 60000,
            ));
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
