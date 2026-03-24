import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { AuthService } from '../auth/auth.service';
import { CompanyService } from '../company/company.service';

@Injectable()
export class SetupService {
    constructor(
        private prisma: PrismaService,
        private authService: AuthService,
        private companyService: CompanyService,
    ) { }

    async checkIsInitialized(): Promise<boolean> {
        const adminCount = await this.prisma.user.count({
            where: {
                role: { in: ['admin', 'super_admin'] }
            }
        });
        return adminCount > 0;
    }

    async initializeSystem(data: any) {
        const isInitialized = await this.checkIsInitialized();
        if (isInitialized) {
            throw new BadRequestException('Sistem zaten kurulu!');
        }

        const { companyName, email, password, name, phone } = data;

        if (!companyName || !email || !password || !name) {
            throw new BadRequestException('Lütfen tüm zorunlu alanları doldurun.');
        }

        const result = await this.prisma.$transaction(async (tx) => {
            // 1. Şirket oluştur
            const company = await tx.company.create({
                data: {
                    name: companyName,
                    type: 'system',
                    phone: phone || null,
                }
            });

            // 2. Devamlılık için şifre hash
            const hashedPassword = await bcrypt.hash(password, 10);

            // 3. Super Admin oluştur
            const admin = await tx.user.create({
                data: {
                    email,
                    password: hashedPassword,
                    name,
                    phone: phone || null,
                    role: 'super_admin',
                    companyId: company.id
                }
            });

            // Login token oluştur
            const { password: _, ...adminResult } = admin;
            const loginResult = await this.authService.login(adminResult);

            // 4. Create base languages for the company
            const baseLanguages = [
                { code: 'tr', name: 'Türkçe' },
                { code: 'en', name: 'English' },
                { code: 'de', name: 'Deutsch' },
                { code: 'ru', name: 'Русский' }
            ];

            for (const lang of baseLanguages) {
                await tx.language.create({
                    data: {
                        companyId: company.id,
                        code: lang.code,
                        name: lang.name
                    }
                });
            }

            return { company, admin: adminResult, loginResult };
        });

        // 5. Seed default departments and bars (outside tx — createMany not in interactive tx)
        await this.companyService.seedDefaults(result.company.id);

        return {
            company: result.company,
            user: result.admin,
            access_token: result.loginResult.access_token
        };
    }
}
