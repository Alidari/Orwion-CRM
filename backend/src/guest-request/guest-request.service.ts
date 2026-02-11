import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GuestRequest, Prisma } from '@prisma/client';

@Injectable()
export class GuestRequestService {
    constructor(private prisma: PrismaService) { }

    async create(data: Prisma.GuestRequestUncheckedCreateInput): Promise<GuestRequest> {
        return this.prisma.guestRequest.create({ data });
    }

    async findAll(query: any): Promise<GuestRequest[]> {
        const { status, department, priority } = query;
        const where: Prisma.GuestRequestWhereInput = {};

        if (status) {
            where.status = status;
        }
        if (department) {
            where.department = department;
        }
        if (priority) {
            where.priority = priority;
        }

        return this.prisma.guestRequest.findMany({
            where,
            orderBy: { createdAt: 'desc' },
        });
    }

    async findOne(id: string): Promise<GuestRequest | null> {
        return this.prisma.guestRequest.findUnique({
            where: { id },
        });
    }

    async update(id: string, data: Prisma.GuestRequestUncheckedUpdateInput): Promise<GuestRequest> {
        return this.prisma.guestRequest.update({
            where: { id },
            data,
        });
    }

    async remove(id: string): Promise<GuestRequest> {
        return this.prisma.guestRequest.delete({ where: { id } });
    }
}
