import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class UserService {
    constructor(private prisma: PrismaService) { }

    async findOne(email: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { email },
            include: { company: true },
        });
    }

    async findById(id: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { id },
            include: { company: true },
        });
    }

    async findOneById(id: string, currentUser: any): Promise<any> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, currentUser);

        const user = await this.prisma.user.findFirst({
            where,
            include: { company: true },
        });
        if (!user) throw new Error('User not found or unauthorized');
        const { password, ...result } = user;
        return {
            ...result,
            company_id: user.companyId,
            allowedModules: user.allowedModules ? JSON.parse(user.allowedModules) : null,
        };
    }

    async create(data: any, user?: any): Promise<User> {
        const hashedPassword = await bcrypt.hash(data.password, 10);
        const { company_id, ...userData } = data;
        const targetCompanyId = (user && user.role === 'super_admin')
            ? (company_id || userData.companyId || user.companyId)
            : (user ? user.companyId : (company_id || userData.companyId));

        return this.prisma.user.create({
            data: {
                ...userData,
                companyId: targetCompanyId,
                password: hashedPassword,
            },
        });
    }

    async update(id: string, data: any, user: any): Promise<User> {
        const checkWhere: any = { id };
        TenantHelper.applyCompanyFilter(checkWhere, user);

        const check = await this.prisma.user.findFirst({ where: checkWhere });
        if (!check) throw new Error('User not found or unauthorized');

        if (data.password && typeof data.password === 'string' && data.password.trim()) {
            data.password = await bcrypt.hash(data.password, 10);
        } else {
            delete data.password;
        }

        const { company_id, allowedModules, ...userData } = data;

        // allowedModules: array → JSON string, null → null
        const modulesValue = allowedModules !== undefined
            ? (Array.isArray(allowedModules) ? JSON.stringify(allowedModules) : allowedModules)
            : undefined;

        return this.prisma.user.update({
            where: { id },
            data: {
                ...userData,
                companyId: company_id || userData.companyId,
                ...(modulesValue !== undefined ? { allowedModules: modulesValue } : {}),
            },
        });
    }

    async findAll(user: any): Promise<any[]> {
        const where: Prisma.UserWhereInput = {};
        TenantHelper.applyCompanyFilter(where, user);

        const users = await this.prisma.user.findMany({
            where,
            include: { company: true },
        });
        return users.map(user => {
            const { password, ...result } = user;
            return {
                ...result,
                company_id: user.companyId,
                allowedModules: user.allowedModules ? JSON.parse(user.allowedModules) : null,
            };
        });
    }

    async findTechnicians(user: any): Promise<any[]> {
        const where: Prisma.UserWhereInput = { role: 'technician' };
        TenantHelper.applyCompanyFilter(where, user);

        const users = await this.prisma.user.findMany({
            where,
            include: { company: true },
        });
        return users.map(user => {
            const { password, ...result } = user;
            return {
                ...result,
                company_id: user.companyId,
            };
        });
    }

    async remove(id: string, user: any): Promise<User> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const check = await this.prisma.user.findFirst({ where });
        if (!check) throw new Error('User not found or unauthorized');
        return this.prisma.user.delete({ where: { id } });
    }
}
