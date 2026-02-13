import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Ticket, Prisma } from '@prisma/client';
import { NotificationService } from '../notification/notification.service';
import { DataMapper } from '../common/utils/data-mapper';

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

    async create(data: any): Promise<Ticket> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        if (!cleanData.priority) cleanData.priority = 'medium';
        if (!cleanData.status) cleanData.status = 'pending';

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
        const { companyId, company_id, status, assignedToId, assetId } = query;
        const where: Prisma.TicketWhereInput = {};

        // Role-based visibility enforcement
        if (user.role === 'customer') {
            where.companyId = user.companyId;
        } else if (user.role === 'technician') {
            // Technicians only see tickets assigned to them
            where.assignedToId = user.id;
        } else if (user.role === 'admin') {
            // Admin can filter by any company or technician
            if (companyId && companyId !== 'undefined') {
                where.companyId = companyId;
            } else if (company_id && company_id !== 'undefined') {
                where.companyId = company_id;
            }

            if (assignedToId && assignedToId !== 'undefined') {
                where.assignedToId = assignedToId;
            }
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

    async findOne(id: string): Promise<any | null> {
        const ticket = await this.prisma.ticket.findUnique({
            where: { id },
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

    async update(id: string, data: any): Promise<Ticket> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);

        // Get current state to check for changes
        const oldTicket = await this.prisma.ticket.findUnique({ where: { id } });

        const ticket = await this.prisma.ticket.update({
            where: { id },
            data: cleanData,
        });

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

    async remove(id: string): Promise<Ticket> {
        return this.prisma.ticket.delete({ where: { id } });
    }
}
