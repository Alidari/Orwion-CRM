import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Proposal, Prisma } from '@prisma/client';
import { DataMapper } from '../common/utils/data-mapper';

@Injectable()
export class ProposalService {
    private readonly mapper = {
        company_id: 'companyId',
        created_by: 'createdById',
    };
    constructor(private prisma: PrismaService) { }

    async create(data: any): Promise<Proposal> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        return this.prisma.proposal.create({ data: cleanData });
    }

    async findAll(query: any, user: any): Promise<Proposal[]> {
        const { companyId, company_id, status } = query;
        const where: Prisma.ProposalWhereInput = {};

        // Role-based visibility enforcement
        if (user.role === 'customer') {
            where.companyId = user.companyId;
        } else if (user.role === 'admin') {
            if (companyId || company_id) {
                where.companyId = companyId || company_id;
            }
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

    async findOne(id: string): Promise<Proposal | null> {
        return this.prisma.proposal.findUnique({
            where: { id },
            include: { company: true, createdBy: true },
        });
    }

    async update(id: string, data: any): Promise<Proposal> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        return this.prisma.proposal.update({
            where: { id },
            data: cleanData,
        });
    }

    async remove(id: string): Promise<Proposal> {
        return this.prisma.proposal.delete({ where: { id } });
    }
}
