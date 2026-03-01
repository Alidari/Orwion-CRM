import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
    constructor(
        private userService: UserService,
        private jwtService: JwtService,
        private prisma: PrismaService,
    ) { }

    async validateUser(email: string, pass: string): Promise<any> {
        const user = await this.userService.findOne(email);
        if (user && await bcrypt.compare(pass, user.password)) {
            const { password, ...result } = user;
            return result;
        }
        return null;
    }

    async login(user: any) {
        const payload = { email: user.email, sub: user.id, role: user.role, companyId: user.companyId };
        return {
            access_token: this.jwtService.sign(payload),
            user: {
                ...user,
                company_id: user.companyId,
                activeModules: user.company?.activeModules ? JSON.parse(user.company.activeModules) : [],
            },
        };
    }

    async register(userData: any) {
        if (process.env.NODE_ENV !== 'test') {
            const adminCount = await this.prisma.user.count({
                where: { role: { in: ['admin', 'super_admin'] } }
            });

            if (adminCount > 0) {
                throw new ForbiddenException('Kayıt işlemi kapalı. Lütfen yöneticiniz ile iletişime geçin.');
            }
        }

        const user = await this.userService.create(userData);
        const { password, ...result } = user;
        return this.login(result);
    }
}
