import { Injectable } from '@nestjs/common';
import { Prisma, ServiceForm } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DataMapper } from '../common/utils/data-mapper';

@Injectable()
export class ServiceFormService {
    private readonly mapper = {
        company_id: 'companyId',
        ticket_id: 'ticketId',
        technician_id: 'technicianId',
    };
    constructor(private prisma: PrismaService) { }

    async findAll(query: any, user: any): Promise<ServiceForm[]> {
        const { companyId, company_id, ticketId, technicianId } = query;
        const where: Prisma.ServiceFormWhereInput = {};

        // Role-based visibility enforcement
        if (user.role === 'customer') {
            where.companyId = user.companyId;
        } else if (user.role === 'technician') {
            where.technicianId = user.id;
        } else if (user.role === 'admin') {
            if (companyId || company_id) {
                where.companyId = companyId || company_id;
            }
            if (technicianId) {
                where.technicianId = technicianId;
            }
        }

        if (ticketId) {
            where.ticketId = ticketId;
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

    async create(data: any): Promise<ServiceForm> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        return this.prisma.serviceForm.create({ data: cleanData });
    }

    async findOne(id: string): Promise<ServiceForm | null> {
        return this.prisma.serviceForm.findUnique({
            where: { id },
            include: { company: true, ticket: true, technician: true },
        });
    }
}
