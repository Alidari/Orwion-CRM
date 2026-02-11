import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InventoryItem, Prisma } from '@prisma/client';

@Injectable()
export class InventoryService {
    constructor(private prisma: PrismaService) { }

    async create(data: Prisma.InventoryItemUncheckedCreateInput): Promise<InventoryItem> {
        return this.prisma.inventoryItem.create({ data });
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

    async update(id: string, data: Prisma.InventoryItemUncheckedUpdateInput): Promise<InventoryItem> {
        return this.prisma.inventoryItem.update({
            where: { id },
            data,
        });
    }

    async remove(id: string): Promise<InventoryItem> {
        return this.prisma.inventoryItem.delete({ where: { id } });
    }
}
