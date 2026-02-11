import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Asset, Prisma } from '@prisma/client';
import { CreateAssetDto } from './dto/create-asset.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';

@Injectable()
export class AssetService {
    constructor(private prisma: PrismaService) { }

    async create(data: CreateAssetDto): Promise<Asset> {
        return this.prisma.asset.create({ data });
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

    async update(id: string, data: UpdateAssetDto): Promise<Asset> {
        return this.prisma.asset.update({
            where: { id },
            data,
        });
    }

    async remove(id: string): Promise<Asset> {
        return this.prisma.asset.delete({ where: { id } });
    }
}
