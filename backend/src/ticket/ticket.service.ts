import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Ticket, Prisma } from '@prisma/client';
import { NotificationService } from '../notification/notification.service';
import { DataMapper } from '../common/utils/data-mapper';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class TicketService {
    private readonly mapper = {
        company_id: 'companyId',
        asset_id: 'assetId',
        assigned_to: 'assignedToId',
        created_by: 'createdById',
    };
    constructor(
        private prisma: PrismaService,
        private notificationService: NotificationService,
    ) { }

    async create(data: any, user: any): Promise<Ticket> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        if (!cleanData.priority) cleanData.priority = 'medium';
        if (!cleanData.status) cleanData.status = 'pending';

        // Auto-assign companyId and creator
        cleanData.companyId = user.companyId;
        cleanData.createdById = user.id;

        const ticket = await this.prisma.ticket.create({ data: cleanData });

        if (cleanData.assignedToId) {
            await this.notificationService.create({
                userId: cleanData.assignedToId,
                title: 'Yeni Ticket Atandı',
                message: `"${ticket.title}" başlıklı ticket size atandı.`,
                type: 'ticket',
            });
        }

        return ticket;
    }

    async findAll(query: any, user: any): Promise<any[]> {
        const { status, assignedToId, assetId } = query;
        const where: Prisma.TicketWhereInput = {};

        // Multi-tenancy isolation
        TenantHelper.applyCompanyFilter(where, user);

        if (user.role === 'technician') {
            where.assignedToId = user.id;
        }

        if (user.role === 'admin') {
            if (query.companyId || query.company_id) {
                where.companyId = query.companyId || query.company_id;
            }
        }

        if (assignedToId && assignedToId !== 'undefined' && user.role === 'admin') {
            where.assignedToId = assignedToId;
        }

        // Common filters
        if (status && status !== 'undefined') {
            where.status = status;
        }
        if (assetId && assetId !== 'undefined') {
            where.assetId = assetId;
        }

        const tickets = await this.prisma.ticket.findMany({
            where,
            include: {
                company: true,
                asset: true,
                createdBy: { select: { id: true, name: true, email: true } },
                assignedTo: { select: { id: true, name: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: query.limit ? parseInt(query.limit) : undefined,
        });

        // Map for frontend compatibility
        return tickets.map(ticket => ({
            ...ticket,
            company_name: ticket.company?.name,
            asset_name: ticket.asset?.name,
            company_id: ticket.companyId,
            asset_id: ticket.assetId,
            assigned_to: ticket.assignedToId,
            created_by: ticket.createdById,
        }));
    }

    async findOne(id: string, user: any): Promise<any | null> {
        const where: Prisma.TicketWhereInput = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const ticket = await this.prisma.ticket.findFirst({
            where,
            include: {
                company: true,
                asset: true,
                createdBy: { select: { id: true, name: true, email: true } },
                assignedTo: { select: { id: true, name: true, email: true } },
            },
        });

        if (!ticket) return null;

        // Map for frontend compatibility
        return {
            ...ticket,
            company_name: ticket.company?.name,
            asset_name: ticket.asset?.name,
            company_id: ticket.companyId,
            asset_id: ticket.assetId,
            assigned_to: ticket.assignedToId,
            created_by: ticket.createdById,
            created_by_name: ticket.createdBy?.name,
        };
    }

    async update(id: string, data: any, user: any): Promise<Ticket> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const oldTicket = await this.prisma.ticket.findFirst({ where });
        if (!oldTicket) throw new Error('Ticket not found');

        // Auto-manage resolvedAt based on status transition
        if (cleanData.status && cleanData.status !== oldTicket.status) {
            const finalStatuses = ['completed', 'cancelled'];
            const openStatuses = ['pending', 'in_progress'];

            if (finalStatuses.includes(cleanData.status) && !oldTicket.resolvedAt) {
                cleanData.resolvedAt = new Date();
            } else if (openStatuses.includes(cleanData.status) && oldTicket.resolvedAt) {
                // Re-opened — reset resolvedAt
                cleanData.resolvedAt = null;
            }
        }

        const ticket = await this.prisma.ticket.update({
            where: { id: oldTicket.id },
            data: cleanData,
        });

        // Ensure companyId doesn't get changed by update if not admin
        if (user.role !== 'admin' && cleanData.companyId) {
            delete cleanData.companyId;
        }

        // 1. Notify technician if NEWLY assigned
        if (cleanData.assignedToId && cleanData.assignedToId !== oldTicket?.assignedToId) {
            await this.notificationService.create({
                userId: cleanData.assignedToId,
                title: 'Yeni Ticket Atandı',
                message: `"${ticket.title}" başlıklı ticket size atandı.`,
                type: 'ticket',
            });
        }

        // 2. Notify relevant parties about status change
        if (cleanData.status && cleanData.status !== oldTicket?.status) {
            // Notify creator
            await this.notificationService.create({
                userId: ticket.createdById,
                title: 'Ticket Durumu Güncellendi',
                message: `"${ticket.title}" başlıklı talebinizin durumu "${ticket.status}" olarak güncellendi.`,
                type: 'ticket',
            });

            // Notify assigned technician (if different from creator)
            if (ticket.assignedToId && ticket.assignedToId !== ticket.createdById) {
                await this.notificationService.create({
                    userId: ticket.assignedToId,
                    title: 'Ticket Durumu Güncellendi',
                    message: `Size atanan "${ticket.title}" başlıklı ticket durumu "${ticket.status}" olarak güncellendi.`,
                    type: 'ticket',
                });
            }
        }

        return ticket;
    }

    async remove(id: string, user: any): Promise<Ticket> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);
        const check = await this.prisma.ticket.findFirst({ where });
        if (!check) throw new Error('Ticket not found');

        return this.prisma.ticket.delete({ where: { id: check.id } });
    }
}
