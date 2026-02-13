import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InventoryItem, Prisma } from '@prisma/client';
import { DataMapper } from '../common/utils/data-mapper';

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

    async create(data: any): Promise<InventoryItem> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        return this.prisma.inventoryItem.create({ data: cleanData });
    }

    async findAll(query: any): Promise<InventoryItem[]> {
        const { companyId, company_id, deviceType } = query;
        const where: Prisma.InventoryItemWhereInput = {};

        if (companyId || company_id) {
            where.companyId = companyId || company_id;
        }
        if (deviceType) {
            where.deviceType = deviceType;
        }

        return this.prisma.inventoryItem.findMany({
            where,
            orderBy: { createdAt: 'desc' },
        });
    }

    async findOne(id: string): Promise<InventoryItem | null> {
        return this.prisma.inventoryItem.findUnique({
            where: { id },
        });
    }

    async update(id: string, data: any): Promise<InventoryItem> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        return this.prisma.inventoryItem.update({
            where: { id },
            data: cleanData,
        });
    }

    async remove(id: string): Promise<InventoryItem> {
        return this.prisma.inventoryItem.delete({ where: { id } });
    }
}
