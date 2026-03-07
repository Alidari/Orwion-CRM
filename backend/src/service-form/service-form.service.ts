import { Injectable } from '@nestjs/common';
import { Prisma, ServiceForm } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DataMapper } from '../common/utils/data-mapper';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class ServiceFormService {
    private readonly mapper = {
        company_id: 'companyId',
        ticket_id: 'ticketId',
        technician_id: 'technicianId',
    };
    constructor(private prisma: PrismaService) { }

    async findAll(query: any, user: any): Promise<ServiceForm[]> {
        const { ticketId, technicianId } = query;
        const where: Prisma.ServiceFormWhereInput = {};

        TenantHelper.applyCompanyFilter(where, user);

        if (user.role === 'technician') {
            where.technicianId = user.id;
        }

        if (user.role === 'admin') {
            if (query.companyId || query.company_id) {
                where.companyId = query.companyId || query.company_id;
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

    async create(data: any, user: any): Promise<ServiceForm> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        cleanData.companyId = user.companyId;
        return this.prisma.serviceForm.create({ data: cleanData });
    }

    async findOne(id: string, user: any): Promise<ServiceForm | null> {
        const where: Prisma.ServiceFormWhereInput = { id };
        TenantHelper.applyCompanyFilter(where, user);
        return this.prisma.serviceForm.findFirst({
            where,
            include: { company: true, ticket: true, technician: true },
        });
    }
}
