import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Proposal, Prisma } from '@prisma/client';
import { DataMapper } from '../common/utils/data-mapper';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class ProposalService {
    private readonly mapper = {
        company_id: 'companyId',
        created_by: 'createdById',
    };
    constructor(private prisma: PrismaService) { }

    async create(data: any, user: any): Promise<Proposal> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        cleanData.companyId = user.companyId;
        cleanData.createdById = user.id;
        return this.prisma.proposal.create({ data: cleanData });
    }

    async findAll(query: any, user: any): Promise<Proposal[]> {
        const { status } = query;
        const where: Prisma.ProposalWhereInput = {};

        TenantHelper.applyCompanyFilter(where, user);

        if (user.role === 'admin' && (query.companyId || query.company_id)) {
            where.companyId = query.companyId || query.company_id;
        }

        if (status) {
            where.status = status;
        }

        return this.prisma.proposal.findMany({
            where,
            include: {
                company: true,
                createdBy: { select: { id: true, name: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    async findOne(id: string, user: any): Promise<Proposal | null> {
        const where: Prisma.ProposalWhereInput = { id };
        TenantHelper.applyCompanyFilter(where, user);

        return this.prisma.proposal.findFirst({
            where,
            include: { company: true, createdBy: true },
        });
    }

    async update(id: string, data: any, user: any): Promise<Proposal> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);
        if (user.role !== 'admin') {
            delete cleanData.companyId;
        }

        const check = await this.prisma.proposal.findFirst({ where });
        if (!check) throw new Error('Proposal not found');

        return this.prisma.proposal.update({
            where: { id: check.id },
            data: cleanData,
        });
    }

    async remove(id: string, user: any): Promise<Proposal> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);
        const check = await this.prisma.proposal.findFirst({ where });
        if (!check) throw new Error('Proposal not found');

        return this.prisma.proposal.delete({ where: { id: check.id } });
    }
}
