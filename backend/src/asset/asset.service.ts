import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Asset, Prisma } from '@prisma/client';
import { DataMapper } from '../common/utils/data-mapper';

@Injectable()
export class AssetService {
    private readonly mapper = {
        company_id: 'companyId',
        installation_date: 'installationDate',
        serial_number: 'serialNumber',
        warranty_months: 'warrantyMonths',
    };
    constructor(private prisma: PrismaService) { }

    async create(data: any): Promise<Asset> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        return this.prisma.asset.create({ data: cleanData });
    }

    async findAll(query: any): Promise<Asset[]> {
        const { companyId, company_id, category, status } = query;
        const where: Prisma.AssetWhereInput = {};

        if (companyId || company_id) {
            where.companyId = companyId || company_id;
        }
        if (category) {
            where.category = category;
        }
        if (status) {
            where.status = status;
        }

        return this.prisma.asset.findMany({
            where,
            include: { company: true },
        });
    }

    async findOne(id: string): Promise<Asset | null> {
        return this.prisma.asset.findUnique({
            where: { id },
            include: { company: true },
        });
    }

    async update(id: string, data: any): Promise<Asset> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        return this.prisma.asset.update({
            where: { id },
            data: cleanData,
        });
    }

    async remove(id: string): Promise<Asset> {
        return this.prisma.asset.delete({ where: { id } });
    }
}
