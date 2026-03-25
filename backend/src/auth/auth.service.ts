import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

// ────── Module normalization ──────
// Old DB entries might lack parent group IDs; infer them from stored child IDs.
const CHILD_TO_PARENT: Record<string, string> = {
    tickets: 'it-consulting',
    assets: 'it-consulting',
    proposals: 'it-consulting',
    'service-forms': 'it-consulting',
    'crm-guests': 'crm',
    'crm-conversations': 'crm',
    'crm-requests': 'crm',
    'guestrelation-reservations': 'guestrelation',
    surveys: 'guestrelation',
    'guestrelation-reviews': 'guestrelation',
};
const ALWAYS_ACTIVE = ['dashboard', 'reports', 'audit-logs', 'settings'];

function normalizeModules(raw: string[]): string[] {
    const set = new Set(raw);
    ALWAYS_ACTIVE.forEach(id => set.add(id));
    raw.forEach(id => {
        const parent = CHILD_TO_PARENT[id];
        if (parent) set.add(parent);
    });
    if (set.has('crm') && !set.has('guest-services')) set.add('guest-services');
    return Array.from(set);
}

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
        // Demo expiry check — before issuing token
        if (user.companyId) {
            const company = await this.prisma.company.findUnique({
                where: { id: user.companyId },
                select: { isDemo: true, demoExpiresAt: true },
            });
            if (company?.isDemo && company.demoExpiresAt && new Date(company.demoExpiresAt) < new Date()) {
                throw new ForbiddenException({ code: 'DEMO_EXPIRED', message: 'Demo süreniz dolmuştur. Lütfen Orwion ile iletişime geçin.' });
            }
        }

        const payload = { email: user.email, sub: user.id, role: user.role, companyId: user.companyId, allowedModules: user.allowedModules || null };
        return {
            access_token: this.jwtService.sign(payload),
            user: {
                ...user,
                company_id: user.companyId,
                activeModules: normalizeModules(user.company?.activeModules ? JSON.parse(user.company.activeModules) : []),
                allowedModules: user.allowedModules ? JSON.parse(user.allowedModules) : null,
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

    async getMe(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { company: true },
        });
        if (!user) return null;
        const { password, ...result } = user;
        return {
            ...result,
            company_id: user.companyId,
            activeModules: normalizeModules(user.company?.activeModules ? JSON.parse(user.company.activeModules) : []),
            allowedModules: user.allowedModules ? JSON.parse(user.allowedModules) : null,
        };
    }
}
