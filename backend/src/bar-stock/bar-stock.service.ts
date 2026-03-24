import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBarDto } from './dto/create-bar.dto';
import { CreateBarStockDto } from './dto/create-bar-stock.dto';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class BarStockService {
    constructor(private prisma: PrismaService) { }

    // Bar management
    async createBar(dto: CreateBarDto, user: any) {
        const companyId = user.effectiveCompanyId || user.companyId;
        const slug = dto.slug || this.slugify(dto.name);

        // Check unique slug per company
        const existing = await this.prisma.bar.findUnique({
            where: { companyId_slug: { companyId, slug } },
        });
        if (existing) {
            throw new ConflictException(`Bu slug zaten mevcut: ${slug}`);
        }

        // Get next order
        const maxOrder = await this.prisma.bar.aggregate({
            where: { companyId },
            _max: { order: true },
        });
        const nextOrder = dto.order ?? ((maxOrder._max.order ?? -1) + 1);

        return this.prisma.bar.create({
            data: {
                name: dto.name,
                slug,
                icon: dto.icon || 'Wine',
                order: nextOrder,
                location: dto.location || null,
                companyId,
            },
        });
    }

    async findAllBars(user: any, includeInactive = false) {
        const where: any = {};
        TenantHelper.applyCompanyFilter(where, user);
        if (!includeInactive) {
            where.isActive = true;
        }
        return this.prisma.bar.findMany({
            where,
            orderBy: { order: 'asc' },
        });
    }

    private slugify(text: string): string {
        return text
            .toLowerCase()
            .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ı/g, 'i')
            .replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ç/g, 'c')
            .replace(/&/g, 'and')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
    }

    async updateBar(id: string, dto: any, user: any) {
        const bar = await this.prisma.bar.findUnique({ where: { id } });
        if (!bar) throw new NotFoundException('Bar bulunamadı');
        if (user.role !== 'super_admin' && bar.companyId !== user.companyId) {
            throw new NotFoundException('Bar bulunamadı');
        }

        // If name changed but no explicit slug given, auto-regenerate slug
        let newSlug = dto.slug;
        if (dto.name && dto.name !== bar.name && !dto.slug) {
            newSlug = this.slugify(dto.name);
        }

        // If slug changing, check uniqueness
        if (newSlug && newSlug !== bar.slug) {
            const existing = await this.prisma.bar.findUnique({
                where: { companyId_slug: { companyId: bar.companyId, slug: newSlug } },
            });
            if (existing) throw new ConflictException(`Bu slug zaten mevcut: ${newSlug}`);
        }

        return this.prisma.bar.update({
            where: { id },
            data: {
                ...(dto.name !== undefined && { name: dto.name }),
                ...(newSlug !== undefined && { slug: newSlug }),
                ...(dto.icon !== undefined && { icon: dto.icon }),
                ...(dto.isActive !== undefined && { isActive: dto.isActive }),
                ...(dto.order !== undefined && { order: dto.order }),
                ...(dto.location !== undefined && { location: dto.location }),
            },
        });
    }

    async deleteBar(id: string, user: any) {
        const bar = await this.prisma.bar.findUnique({ where: { id } });
        if (!bar) throw new NotFoundException('Bar bulunamadı');
        if (user.role !== 'super_admin' && bar.companyId !== user.companyId) {
            throw new NotFoundException('Bar bulunamadı');
        }
        // Check if bar has stocks
        const stockCount = await this.prisma.barStock.count({ where: { barId: id } });
        if (stockCount > 0) {
            // Soft delete instead — set isActive false
            return this.prisma.bar.update({ where: { id }, data: { isActive: false } });
        }
        return this.prisma.bar.delete({ where: { id } });
    }

    async reorderBars(ids: string[], user: any) {
        const updates = ids.map((id, index) =>
            this.prisma.bar.update({ where: { id }, data: { order: index } })
        );
        return this.prisma.$transaction(updates);
    }

    /**
     * Resolves a bar by UUID or by slug/name/location fallback.
     * Frontend may send slug strings like 'lobby', 'havuz' etc.
     * This ensures backward compatibility with old URL patterns.
     */
    private async resolveBar(barId: string, user: any) {
        const companyFilter: any = {};
        TenantHelper.applyCompanyFilter(companyFilter, user);

        // 1. Try exact UUID lookup first
        const byId = await this.prisma.bar.findFirst({ where: { id: barId, ...companyFilter } });
        if (byId) return byId;

        // 2. Fallback: fuzzy slug match against name or location (both directions)
        const all = await this.prisma.bar.findMany({ where: companyFilter });
        const slug = barId.toLowerCase();

        const bySlug = all.find(b => {
            const name = b.name.toLowerCase();
            const loc = (b.location || '').toLowerCase();
            // Check both directions: slug ⊆ field OR field ⊆ slug
            return name.includes(slug) || slug.includes(name) ||
                loc.includes(slug) || slug.includes(loc);
        });
        if (bySlug) return bySlug;

        // 3. Last resort: return first bar of company (works for single-bar companies)
        return all[0] || null;
    }

    // Stock management
    async getEuroRate(): Promise<number> {
        try {
            console.log('[CURRENCY] Fetching live Euro rate...');
            const axios = require('axios');
            const response = await axios.get('https://api.exchangerate-api.com/v4/latest/EUR', { timeout: 3000 });
            const rate = response.data.rates.TRY;
            console.log(`[CURRENCY] Live Euro rate fetched: ${rate}`);
            return rate || 36.5; // Updated internal fallback
        } catch (error) {
            console.error('[CURRENCY] Failed to fetch Euro rate:', error.message);
            return 36.5;
        }
    }

    async findStock(barId: string, user: any, date?: string) {
        const targetDate = date || new Date().toISOString().split('T')[0];

        console.log(`[STOCK] Checking bar access: barId=${barId}, user.role=${user.role}, user.companyId=${user.companyId}`);
        const bar = await this.resolveBar(barId, user);
        if (!bar) {
            console.error(`[STOCK] Bar not found or unauthorized for user ${user.id}. barId=${barId}`);
            throw new Error('Unauthorized or Bar not found');
        }

        // Always use the real DB id (UUID) for stock lookup
        const realBarId = bar.id;

        const stock = await this.prisma.barStock.findUnique({
            where: { barId_date: { barId: realBarId, date: targetDate } },
        });

        if (stock) {
            console.log(`[STOCK] Found existing stock for bar ${bar.name} (${realBarId}) on ${targetDate}.`);
            const rawItems = JSON.parse(stock.items);
            const items = rawItems.map((item: any) => ({
                productName: item.productName || item.product_name || item.name || '',
                unit: item.unit || 'Adet',
                yesterdayRemaining: item.yesterdayRemaining || item.yesterday_remaining || item.quantity || 0,
                received: item.received || 0,
                todayCount: item.todayCount || item.today_count || 0,
                consumption: item.consumption || 0,
                unitPriceTl: item.unitPriceTl || item.unit_price_tl || item.price || 0,
                totalCostTl: item.totalCostTl || item.total_cost_tl || 0,
                totalCostEur: item.totalCostEur || item.total_cost_eur || 0,
            }));
            return { ...stock, barId: realBarId, barName: bar.name, items };
        }

        const liveEuroRate = await this.getEuroRate();
        console.log(`[STOCK] No existing record for ${bar.name}. Using live rate: ${liveEuroRate}`);

        return { barId: realBarId, barName: bar.name, date: targetDate, items: [], euroRate: liveEuroRate };
    }

    async saveStock(barId: string, dto: CreateBarStockDto, user: any) {
        const { date, euroRate, items } = dto;

        const bar = await this.resolveBar(barId, user);
        if (!bar) throw new Error('Unauthorized or Bar not found');
        const realBarId = bar.id;

        console.log(`[STOCK] Saving stock for bar ${bar.name} (${realBarId}), date=${date}`);

        return this.prisma.barStock.upsert({
            where: { barId_date: { barId: realBarId, date } },
            update: { euroRate, items: JSON.stringify(items), updatedById: user.id },
            create: { barId: realBarId, date, euroRate, items: JSON.stringify(items), updatedById: user.id },
        });
    }

    async exportStock(barId: string, date: string, format: string, user: any) {
        console.log(`Exporting stock for bar: ${barId}, date: ${date}, format: ${format}`);
        try {
            const bar = await this.resolveBar(barId, user);
            if (!bar) throw new Error('Unauthorized or Bar not found');
            const realBarId = bar.id;

            const stock = await this.prisma.barStock.findUnique({
                where: { barId_date: { barId: realBarId, date } },
            });

            if (!stock || !stock.items) {
                console.error('Stock data not found in DB');
                throw new NotFoundException('Stock data not found');
            }

            const items = JSON.parse(stock.items);
            console.log(`Found ${items.length} items to export`);

            const ExcelJS = require('exceljs');
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Stok Sayımı');

            // Header styles
            worksheet.columns = [
                { header: 'Ürün Adı', key: 'productName', width: 25 },
                { header: 'Birim', key: 'unit', width: 10 },
                { header: 'Dünden Kalan', key: 'yesterdayRemaining', width: 15 },
                { header: 'Çekilen', key: 'received', width: 15 },
                { header: 'Bugün Sayılan', key: 'todayCount', width: 15 },
                { header: 'Tüketim', key: 'consumption', width: 15 },
                { header: 'Birim Fiyat (TL)', key: 'unitPriceTl', width: 15 },
                { header: 'Toplam (TL)', key: 'totalCostTl', width: 15 },
                { header: 'Toplam (EUR)', key: 'totalCostEur', width: 15 },
            ];

            // Format header row
            worksheet.getRow(1).font = { bold: true };
            worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

            // Add rows
            items.forEach((item: any) => {
                worksheet.addRow({
                    productName: item.productName || item.product_name,
                    unit: item.unit,
                    yesterdayRemaining: item.yesterdayRemaining || item.yesterday_remaining || 0,
                    received: item.received || 0,
                    todayCount: item.todayCount || item.today_count || 0,
                    consumption: item.consumption || 0,
                    unitPriceTl: item.unitPriceTl || item.unit_price_tl || 0,
                    totalCostTl: item.totalCostTl || item.total_cost_tl || 0,
                    totalCostEur: item.totalCostEur || item.total_cost_eur || 0,
                });
            });

            // Add summary info at the top
            worksheet.insertRow(1, [`Bar: ${bar?.name || barId} - Tarih: ${date} - Euro Kuru: ${stock.euroRate}`]);
            worksheet.mergeCells(1, 1, 1, 9);
            worksheet.getRow(1).font = { size: 14, bold: true };

            if (format === 'pdf') {
                const pdfmake = require('pdfmake');
                const path = require('path');

                pdfmake.fonts = {
                    Roboto: {
                        normal: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-Regular.ttf'),
                        bold: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-Medium.ttf'),
                        italics: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-Italic.ttf'),
                        bolditalics: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-MediumItalic.ttf')
                    }
                };

                const docDefinition = {
                    pageOrientation: 'landscape' as any,
                    content: [
                        { text: `Stok Sayım Raporu - ${bar?.name || barId}`, style: 'header' },
                        { text: `Tarih: ${date} | Euro Kuru: ${stock.euroRate}`, style: 'subheader' },
                        {
                            table: {
                                headerRows: 1,
                                widths: ['*', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto'],
                                body: [
                                    [
                                        { text: 'Ürün Adı', style: 'tableHeader' },
                                        { text: 'Birim', style: 'tableHeader' },
                                        { text: 'Dünden', style: 'tableHeader' },
                                        { text: 'Çekilen', style: 'tableHeader' },
                                        { text: 'Sayılan', style: 'tableHeader' },
                                        { text: 'Tüketim', style: 'tableHeader' },
                                        { text: 'Fiyat(TL)', style: 'tableHeader' },
                                        { text: 'Toplam(TL)', style: 'tableHeader' }
                                    ],
                                    ...items.map((item: any) => [
                                        { text: String(item.productName || item.product_name || '') },
                                        { text: String(item.unit || '') },
                                        { text: String(item.yesterdayRemaining || item.yesterday_remaining || 0) },
                                        { text: String(item.received || 0) },
                                        { text: String(item.todayCount || item.today_count || 0) },
                                        { text: String(item.consumption || 0) },
                                        { text: (item.unitPriceTl || item.unit_price_tl || 0).toFixed(2) },
                                        { text: (item.totalCostTl || item.total_cost_tl || 0).toFixed(2) }
                                    ])
                                ]
                            }
                        }
                    ],
                    styles: {
                        header: { fontSize: 18, bold: true, margin: [0, 0, 0, 10] as any },
                        subheader: { fontSize: 12, margin: [0, 0, 0, 20] as any },
                        tableHeader: { bold: true, fontSize: 11, color: 'black' }
                    },
                    defaultStyle: {
                        font: 'Roboto'
                    }
                };

                const doc = pdfmake.createPdf(docDefinition);
                return await doc.getBuffer();
            }

            return await workbook.xlsx.writeBuffer();
        } catch (error) {
            console.error('Export failed:', error);
            throw error;
        }
    }
}
