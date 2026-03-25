import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Company, Prisma } from '@prisma/client';
import { CreateCompanyDto } from './dto/create-company.dto';

const DEFAULT_DEPARTMENTS = [
    { name: 'Ön Büro',      slug: 'on-buro',      icon: 'Hotel',    color: 'bg-green-500',  order: 0 },
    { name: 'F&B',           slug: 'fb',            icon: 'Utensils', color: 'bg-orange-500', order: 1 },
    { name: 'Teknik Servis', slug: 'teknik',        icon: 'Wrench',   color: 'bg-blue-500',   order: 2 },
    { name: 'Housekeeping',  slug: 'housekeeping',  icon: 'Sparkles', color: 'bg-purple-500', order: 3 },
    { name: 'Bilgi İşlem',   slug: 'bilgi-islem',   icon: 'Laptop',   color: 'bg-slate-600',  order: 4 },
];

const DEFAULT_BARS = [
    { name: 'Lobby Bar',   slug: 'lobby-bar',   icon: 'Coffee',   order: 0 },
    { name: 'Servis Bar',  slug: 'servis-bar',  icon: 'Utensils', order: 1 },
    { name: 'Vitamin Bar', slug: 'vitamin-bar', icon: 'Wine',     order: 2 },
    { name: 'Havuz Bar',   slug: 'havuz-bar',   icon: 'Waves',    order: 3 },
    { name: 'Plaj Bar',    slug: 'plaj-bar',    icon: 'Umbrella', order: 4 },
    { name: 'Amfi Bar',    slug: 'amfi-bar',    icon: 'Music',    order: 5 },
    { name: 'Teras Bar',   slug: 'teras-bar',   icon: 'Building', order: 6 },
];

function slugify(text: string): string {
    return text
        .toLowerCase()
        .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
        .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

@Injectable()
export class CompanyService {
    constructor(private prisma: PrismaService) { }

    async create(dto: CreateCompanyDto): Promise<Company> {
        const { departments: customDepts, bars: customBars, ...companyData } = dto;

        const company = await this.prisma.company.create({
            data: {
                name: companyData.name,
                address: companyData.address,
                phone: companyData.phone,
                email: companyData.email,
                taxNumber: companyData.taxNumber,
                contactPerson: companyData.contactPerson,
                logoUrl: companyData.logoUrl,
                activeModules: companyData.activeModules || JSON.stringify(["dashboard", "it-consulting", "tickets", "assets", "proposals", "service-forms", "crm", "crm-guests", "crm-conversations", "crm-requests", "guest-services", "bar-stock", "guestrelation", "guestrelation-reservations", "surveys", "guestrelation-reviews"]),
            },
        });

        // Seed departments — use custom list if provided, otherwise defaults
        const deptData = (customDepts && customDepts.length > 0)
            ? customDepts.map((d, i) => ({
                name: d.name,
                slug: slugify(d.name),
                icon: d.icon || 'Building',
                color: d.color || 'bg-blue-500',
                order: i,
                companyId: company.id,
            }))
            : DEFAULT_DEPARTMENTS.map(d => ({ ...d, companyId: company.id }));

        await this.prisma.department.createMany({ data: deptData });

        // Seed bars — use custom list if provided, otherwise defaults
        const barData = (customBars && customBars.length > 0)
            ? customBars.map((b, i) => ({
                name: b.name,
                slug: slugify(b.name),
                icon: b.icon || 'Coffee',
                order: i,
                companyId: company.id,
            }))
            : DEFAULT_BARS.map(b => ({ ...b, companyId: company.id }));

        await this.prisma.bar.createMany({ data: barData });

        return company;
    }

    /**
     * Seeds default departments and bars for a company.
     * Safe to call multiple times — skips if defaults already exist.
     */
    async seedDefaults(companyId: string): Promise<void> {
        const existingDepts = await this.prisma.department.count({ where: { companyId } });
        if (existingDepts === 0) {
            await this.prisma.department.createMany({
                data: DEFAULT_DEPARTMENTS.map(d => ({ ...d, companyId })),
            });
        }

        const existingBars = await this.prisma.bar.count({ where: { companyId } });
        if (existingBars === 0) {
            await this.prisma.bar.createMany({
                data: DEFAULT_BARS.map(b => ({ ...b, companyId })),
            });
        }
    }

    async findAll(includeDemo = false): Promise<Company[]> {
        const where: Prisma.CompanyWhereInput = {};
        if (!includeDemo) (where as any).isDemo = false;
        return this.prisma.company.findMany({ where });
    }

    async findOne(id: string): Promise<Company | null> {
        return this.prisma.company.findUnique({ where: { id } });
    }

    async update(id: string, data: Prisma.CompanyUpdateInput): Promise<Company> {
        return this.prisma.company.update({
            where: { id },
            data,
        });
    }

    async remove(id: string): Promise<Company> {
        return this.prisma.company.delete({ where: { id } });
    }
}
