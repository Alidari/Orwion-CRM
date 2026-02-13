import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
    constructor(private prisma: PrismaService) { }

    async findOne(email: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { email },
        });
    }

    async findById(id: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { id },
        });
    }

    async create(data: any): Promise<User> {
        const hashedPassword = await bcrypt.hash(data.password, 10);
        const { company_id, ...userData } = data;

        return this.prisma.user.create({
            data: {
                ...userData,
                companyId: company_id || userData.companyId,
                password: hashedPassword,
            },
        });
    }

    async update(id: string, data: any): Promise<User> {
        if (data.password && typeof data.password === 'string') {
            data.password = await bcrypt.hash(data.password, 10);
        }

        const { company_id, ...userData } = data;
        return this.prisma.user.update({
            where: { id },
            data: {
                ...userData,
                companyId: company_id || userData.companyId,
            },
        });
    }

    async findAll(): Promise<any[]> {
        const users = await this.prisma.user.findMany({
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

    async findTechnicians(): Promise<any[]> {
        const users = await this.prisma.user.findMany({
            where: { role: 'technician' },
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

    async remove(id: string): Promise<User> {
        return this.prisma.user.delete({ where: { id } });
    }
}
