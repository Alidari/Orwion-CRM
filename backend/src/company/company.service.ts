import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Company, Prisma } from '@prisma/client';

@Injectable()
export class CompanyService {
    constructor(private prisma: PrismaService) { }

    async create(data: Prisma.CompanyCreateInput): Promise<Company> {
        return this.prisma.company.create({ data });
    }

    async findAll(): Promise<Company[]> {
        return this.prisma.company.findMany({
            where: {
                type: { not: 'system' }
            }
        });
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
