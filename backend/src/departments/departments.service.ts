import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantHelper } from '../common/utils/tenant-helper';
import { CreateDepartmentDto, UpdateDepartmentDto } from './dto/department.dto';

function slugify(text: string): string {
    return text
        .toLowerCase()
        .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ı/g, 'i')
        .replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ç/g, 'c')
        .replace(/&/g, 'and')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

@Injectable()
export class DepartmentsService {
    constructor(private prisma: PrismaService) {}

    async findAll(user: any) {
        const where: any = { isActive: true };
        TenantHelper.applyCompanyFilter(where, user);
        return this.prisma.department.findMany({
            where,
            orderBy: { order: 'asc' },
        });
    }

    async findAllAdmin(user: any) {
        const where: any = {};
        TenantHelper.applyCompanyFilter(where, user);
        return this.prisma.department.findMany({
            where,
            orderBy: { order: 'asc' },
        });
    }

    async create(dto: CreateDepartmentDto, user: any) {
        const companyId = user.effectiveCompanyId || user.companyId;
        const slug = dto.slug || slugify(dto.name);

        // Check unique slug per company
        const existing = await this.prisma.department.findUnique({
            where: { companyId_slug: { companyId, slug } },
        });
        if (existing) {
            throw new ConflictException(`Bu slug zaten mevcut: ${slug}`);
        }

        // Get next order
        const maxOrder = await this.prisma.department.aggregate({
            where: { companyId },
            _max: { order: true },
        });
        const nextOrder = dto.order ?? ((maxOrder._max.order ?? -1) + 1);

        return this.prisma.department.create({
            data: {
                companyId,
                name: dto.name,
                slug,
                icon: dto.icon || 'Building',
                color: dto.color || 'bg-blue-500',
                order: nextOrder,
            },
        });
    }

    async update(id: string, dto: UpdateDepartmentDto, user: any) {
        const dept = await this.prisma.department.findUnique({ where: { id } });
        if (!dept) throw new NotFoundException('Departman bulunamadı');

        // Tenant isolation check
        if (user.role !== 'super_admin' && dept.companyId !== user.companyId) {
            throw new NotFoundException('Departman bulunamadı');
        }

        // If name changed but no explicit slug given, auto-regenerate slug
        let newSlug = dto.slug;
        if (dto.name && dto.name !== dept.name && !dto.slug) {
            newSlug = slugify(dto.name);
        }

        // If slug is changing, check uniqueness
        if (newSlug && newSlug !== dept.slug) {
            const existing = await this.prisma.department.findUnique({
                where: { companyId_slug: { companyId: dept.companyId, slug: newSlug } },
            });
            if (existing) throw new ConflictException(`Bu slug zaten mevcut: ${newSlug}`);
        }

        return this.prisma.department.update({
            where: { id },
            data: {
                ...(dto.name !== undefined && { name: dto.name }),
                ...(newSlug !== undefined && { slug: newSlug }),
                ...(dto.icon !== undefined && { icon: dto.icon }),
                ...(dto.color !== undefined && { color: dto.color }),
                ...(dto.order !== undefined && { order: dto.order }),
                ...(dto.isActive !== undefined && { isActive: dto.isActive }),
            },
        });
    }

    async delete(id: string, user: any) {
        const dept = await this.prisma.department.findUnique({ where: { id } });
        if (!dept) throw new NotFoundException('Departman bulunamadı');

        if (user.role !== 'super_admin' && dept.companyId !== user.companyId) {
            throw new NotFoundException('Departman bulunamadı');
        }

        return this.prisma.department.delete({ where: { id } });
    }

    async reorder(ids: string[], user: any) {
        const updates = ids.map((id, index) =>
            this.prisma.department.update({
                where: { id },
                data: { order: index },
            })
        );
        return this.prisma.$transaction(updates);
    }
}
