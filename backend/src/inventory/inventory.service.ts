import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InventoryItem, Prisma } from '@prisma/client';
import { DataMapper } from '../common/utils/data-mapper';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class InventoryService {
    private readonly mapper = {
        company_id: 'companyId',
        device_type: 'deviceType',
        serial_number: 'serialNumber',
        purchase_date: 'purchaseDate',
        warranty_status: 'warrantyStatus',
    };
    constructor(private prisma: PrismaService) { }

    async create(data: any, user: any): Promise<InventoryItem> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        cleanData.companyId = user.companyId;
        return this.prisma.inventoryItem.create({ data: cleanData });
    }

    async findAll(query: any, user: any): Promise<InventoryItem[]> {
        const { deviceType } = query;
        const where: Prisma.InventoryItemWhereInput = {};

        TenantHelper.applyCompanyFilter(where, user);

        if (user.role === 'admin' && (query.companyId || query.company_id)) {
            where.companyId = query.companyId || query.company_id;
        }
        if (deviceType) {
            where.deviceType = deviceType;
        }

        return this.prisma.inventoryItem.findMany({
            where,
            orderBy: { createdAt: 'desc' },
        });
    }

    async findOne(id: string, user: any): Promise<InventoryItem | null> {
        const where: Prisma.InventoryItemWhereInput = { id };
        TenantHelper.applyCompanyFilter(where, user);
        return this.prisma.inventoryItem.findFirst({
            where,
        });
    }

    async update(id: string, data: any, user: any): Promise<InventoryItem> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        if (user.role !== 'admin') {
            delete cleanData.companyId;
        }

        const check = await this.prisma.inventoryItem.findFirst({ where });
        if (!check) throw new Error('Inventory item not found');

        return this.prisma.inventoryItem.update({
            where: { id: check.id },
            data: cleanData,
        });
    }

    async remove(id: string, user: any): Promise<InventoryItem> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);
        const check = await this.prisma.inventoryItem.findFirst({ where });
        if (!check) throw new Error('Inventory item not found');

        return this.prisma.inventoryItem.delete({ where: { id: check.id } });
    }
}
