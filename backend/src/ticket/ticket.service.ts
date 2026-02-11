import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Ticket, Prisma } from '@prisma/client';

@Injectable()
export class TicketService {
    constructor(private prisma: PrismaService) { }

    async create(data: Prisma.TicketUncheckedCreateInput): Promise<Ticket> {
        return this.prisma.ticket.create({ data });
    }

    async findAll(query: any): Promise<Ticket[]> {
        const { companyId, company_id, status, assignedToId, assetId } = query;
        const where: Prisma.TicketWhereInput = {};

        if (companyId || company_id) {
            where.companyId = companyId || company_id;
        }
        if (status) {
            where.status = status;
        }
        if (assignedToId) {
            where.assignedToId = assignedToId;
        }
        if (assetId) {
            where.assetId = assetId;
        }

        return this.prisma.ticket.findMany({
            where,
            include: {
                company: true,
                asset: true,
                createdBy: { select: { id: true, name: true, email: true } },
                assignedTo: { select: { id: true, name: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    async findOne(id: string): Promise<Ticket | null> {
        return this.prisma.ticket.findUnique({
            where: { id },
            include: {
                company: true,
                asset: true,
                createdBy: { select: { id: true, name: true, email: true } },
                assignedTo: { select: { id: true, name: true, email: true } },
            },
        });
    }

    async update(id: string, data: Prisma.TicketUncheckedUpdateInput): Promise<Ticket> {
        return this.prisma.ticket.update({
            where: { id },
            data,
        });
    }

    async remove(id: string): Promise<Ticket> {
        return this.prisma.ticket.delete({ where: { id } });
    }
}
