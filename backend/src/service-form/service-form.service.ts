import { Injectable } from '@nestjs/common';
import { Prisma, ServiceForm } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ServiceFormService {
    constructor(private prisma: PrismaService) { }

    async findAll(query: any): Promise<ServiceForm[]> {
        const { companyId, company_id, ticketId, technicianId } = query;
        const where: Prisma.ServiceFormWhereInput = {};

        if (companyId || company_id) {
            where.companyId = companyId || company_id;
        }
        if (ticketId) {
            where.ticketId = ticketId;
        }
        if (technicianId) {
            where.technicianId = technicianId;
        }

        return this.prisma.serviceForm.findMany({
            where,
            include: {
                company: true,
                ticket: true,
                technician: { select: { id: true, name: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    async create(data: Prisma.ServiceFormUncheckedCreateInput): Promise<ServiceForm> {
        return this.prisma.serviceForm.create({ data });
    }

    async findOne(id: string): Promise<ServiceForm | null> {
        return this.prisma.serviceForm.findUnique({
            where: { id },
            include: { company: true, ticket: true, technician: true },
        });
    }
}
