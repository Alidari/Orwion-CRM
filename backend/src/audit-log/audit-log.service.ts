import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantHelper } from '../common/utils/tenant-helper';

export interface AuditLogFilters {
    startDate?: string;
    endDate?: string;
    entity?: string;
    companyId?: string;
    page?: number;
    limit?: number;
}

@Injectable()
export class AuditLogService {
    constructor(private prisma: PrismaService) { }

    async findAll(user: any, filters: AuditLogFilters = {}) {
        const { startDate, endDate, entity, companyId, page = 1, limit = 25 } = filters;
        const skip = (page - 1) * limit;

        const where: any = {};

        // Role-based company filtering
        if (user.role === 'super_admin') {
            if (companyId) {
                where.companyId = companyId;
            } else if (user.effectiveCompanyId) {
                where.companyId = user.effectiveCompanyId;
            }
            // If no filter, super_admin sees all
        } else {
            // admin and others see only their own company
            where.companyId = user.companyId;
        }

        // Date range filter
        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate) where.createdAt.gte = new Date(startDate);
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                where.createdAt.lte = end;
            }
        }

        // Entity filter
        if (entity) {
            where.entity = entity;
        }

        const [data, total] = await Promise.all([
            (this.prisma as any).auditLog.findMany({
                where,
                include: { company: true },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            (this.prisma as any).auditLog.count({ where }),
        ]);

        return {
            data,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }

    async getEntityTypes(user: any): Promise<string[]> {
        const where: any = {};
        if (user.role !== 'super_admin') {
            where.companyId = user.companyId;
        } else if (user.effectiveCompanyId) {
            where.companyId = user.effectiveCompanyId;
        }

        const entities = await (this.prisma as any).auditLog.findMany({
            where,
            select: { entity: true },
            distinct: ['entity'],
            orderBy: { entity: 'asc' },
        });
        return entities.map(e => e.entity);
    }
}
