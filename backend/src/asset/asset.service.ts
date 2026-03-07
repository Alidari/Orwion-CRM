import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Asset, Prisma } from '@prisma/client';
import { DataMapper } from '../common/utils/data-mapper';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class AssetService {
    private readonly mapper = {
        company_id: 'companyId',
        installation_date: 'installationDate',
        serial_number: 'serialNumber',
        warranty_months: 'warrantyMonths',
    };
    constructor(private prisma: PrismaService) { }

    async create(data: any, user: any): Promise<Asset> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        cleanData.companyId = user.companyId;
        return this.prisma.asset.create({ data: cleanData });
    }

    async findAll(query: any, user: any): Promise<Asset[]> {
        const { category, status } = query;
        const where: Prisma.AssetWhereInput = {};

        TenantHelper.applyCompanyFilter(where, user);

        if (user.role === 'admin' && (query.companyId || query.company_id)) {
            where.companyId = query.companyId || query.company_id;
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

    async findOne(id: string, user: any): Promise<Asset | null> {
        const where: Prisma.AssetWhereInput = { id };
        TenantHelper.applyCompanyFilter(where, user);

        return this.prisma.asset.findFirst({
            where,
            include: { company: true },
        });
    }

    async update(id: string, data: any, user: any): Promise<Asset> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);
        if (user.role !== 'admin') {
            delete cleanData.companyId;
        }

        const check = await this.prisma.asset.findFirst({ where });
        if (!check) throw new Error('Asset not found');

        return this.prisma.asset.update({
            where: { id: check.id },
            data: cleanData,
        });
    }

    async remove(id: string, user: any): Promise<Asset> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);
        const check = await this.prisma.asset.findFirst({ where });
        if (!check) throw new Error('Asset not found');

        return this.prisma.asset.delete({ where: { id: check.id } });
    }
}
