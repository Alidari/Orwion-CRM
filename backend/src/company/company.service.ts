import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Company, Prisma } from '@prisma/client';

@Injectable()
export class CompanyService {
    constructor(private prisma: PrismaService) { }

    async create(data: Prisma.CompanyCreateInput): Promise<Company> {
        return this.prisma.company.create({ data });
    }

    async findAll(includeDemo = false): Promise<Company[]> {
        const where: Prisma.CompanyWhereInput = {};
        if (!includeDemo) (where as any).isDemo = false;
        return this.prisma.company.findMany({ where });
    }

    async findOne(id: string): Promise<Company | null> {
        return this.prisma.company.findUnique({ where: { id } });
    }

    async update(id: string, data: Prisma.CompanyUpdateInput): Promise<Company> {
        return this.prisma.company.update({
            where: { id },
            data,
        });
    }

    async remove(id: string): Promise<Company> {
        return this.prisma.company.delete({ where: { id } });
    }
}
