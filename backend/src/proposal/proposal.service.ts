import { Injectable } from '@nestjs/common';
import { Proposal, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProposalService {
    constructor(private prisma: PrismaService) { }

    async create(data: Prisma.ProposalUncheckedCreateInput): Promise<Proposal> {
        return this.prisma.proposal.create({ data });
    }

    async findAll(query: any): Promise<Proposal[]> {
        const { companyId, company_id, status } = query;
        const where: Prisma.ProposalWhereInput = {};

        if (companyId || company_id) {
            where.companyId = companyId || company_id;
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

    async update(id: string, data: Prisma.ProposalUncheckedUpdateInput): Promise<Proposal> {
        return this.prisma.proposal.update({
            where: { id },
            data,
        });
    }

    async remove(id: string): Promise<Proposal> {
        return this.prisma.proposal.delete({ where: { id } });
    }
}
