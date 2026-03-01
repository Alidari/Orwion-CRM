import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBarDto } from './dto/create-bar.dto';
import { CreateBarStockDto } from './dto/create-bar-stock.dto';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class BarStockService {
    constructor(private prisma: PrismaService) { }

    // Bar management
    async createBar(dto: CreateBarDto, user: any) {
        return this.prisma.bar.create({
            data: {
                ...dto,
                companyId: user.companyId
            },
        });
    }

    async findAllBars(user: any) {
        const where: any = {};
        TenantHelper.applyCompanyFilter(where, user);
        return this.prisma.bar.findMany({
            where,
            orderBy: { name: 'asc' },
        });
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

        // Ensure bar belongs to company
        const barWhere: any = { id: barId };
        TenantHelper.applyCompanyFilter(barWhere, user);
        console.log(`[STOCK] Checking bar access: barId=${barId}, user.role=${user.role}, user.companyId=${user.companyId}, user.effectiveCompanyId=${user.effectiveCompanyId}, filter=`, barWhere);
        const bar = await this.prisma.bar.findFirst({ where: barWhere });
        if (!bar) {
            console.error(`[STOCK] Bar not found or unauthorized for user ${user.id}. Filter:`, barWhere);
            throw new Error('Unauthorized or Bar not found');
        }

        const stock = await this.prisma.barStock.findUnique({
            where: {
                barId_date: {
                    barId,
                    date: targetDate,
                },
            },
        });

        if (stock) {
            console.log(`[STOCK] Found existing stock for ${barId} on ${targetDate}. Stored rate: ${stock.euroRate}`);
            const rawItems = JSON.parse(stock.items);
            // Normalize snake_case keys to camelCase for backwards compatibility
            const items = rawItems.map((item: any) => ({
                productName: item.productName || item.product_name || '',
                unit: item.unit || 'Adet',
                yesterdayRemaining: item.yesterdayRemaining || item.yesterday_remaining || 0,
                received: item.received || 0,
                todayCount: item.todayCount || item.today_count || 0,
                consumption: item.consumption || 0,
                unitPriceTl: item.unitPriceTl || item.unit_price_tl || 0,
                totalCostTl: item.totalCostTl || item.total_cost_tl || 0,
                totalCostEur: item.totalCostEur || item.total_cost_eur || 0,
            }));
            return {
                ...stock,
                items,
            };
        }

        // If no stock record exists for today, fetch the latest live currency rate
        const liveEuroRate = await this.getEuroRate();
        console.log(`[STOCK] No existing record. Using live rate: ${liveEuroRate}`);

        return {
            barId,
            date: targetDate,
            items: [],
            euroRate: liveEuroRate,
        };
    }

    async saveStock(barId: string, dto: CreateBarStockDto, user: any) {
        const { date, euroRate, items } = dto;

        // Ensure bar belongs to company
        const barWhere: any = { id: barId };
        TenantHelper.applyCompanyFilter(barWhere, user);
        console.log(`[STOCK] Saving stock, checking bar access: barId=${barId}, user.role=${user.role}, filter=`, barWhere);
        const bar = await this.prisma.bar.findFirst({ where: barWhere });
        if (!bar) throw new Error('Unauthorized or Bar not found');

        return this.prisma.barStock.upsert({
            where: {
                barId_date: {
                    barId,
                    date,
                },
            },
            update: {
                euroRate,
                items: JSON.stringify(items),
                updatedById: user.id,
            },
            create: {
                barId,
                date,
                euroRate,
                items: JSON.stringify(items),
                updatedById: user.id,
            },
        });
    }

    async exportStock(barId: string, date: string, format: string, user: any) {
        console.log(`Exporting stock for bar: ${barId}, date: ${date}, format: ${format}`);
        try {
            const barWhere: any = { id: barId };
            TenantHelper.applyCompanyFilter(barWhere, user);
            const bar = await this.prisma.bar.findFirst({ where: barWhere });
            if (!bar) throw new Error('Unauthorized or Bar not found');

            const stock = await this.prisma.barStock.findUnique({
                where: {
                    barId_date: {
                        barId,
                        date,
                    },
                },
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
                const PdfPrinter = require('pdfmake/js/Printer').default;
                const path = require('path');

                const fonts = {
                    Roboto: {
                        normal: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-Regular.ttf'),
                        bold: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-Medium.ttf'),
                        italics: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-Italic.ttf'),
                        bolditalics: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-MediumItalic.ttf')
                    }
                };

                const printer = new PdfPrinter(fonts);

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

                const pdfDoc = await printer.createPdfKitDocument(docDefinition);

                return new Promise((resolve, reject) => {
                    const chunks: any[] = [];
                    pdfDoc.on('data', (chunk: any) => chunks.push(chunk));
                    pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
                    pdfDoc.on('error', reject);
                    pdfDoc.end();
                });
            }

            return await workbook.xlsx.writeBuffer();
        } catch (error) {
            console.error('Export failed:', error);
            throw error;
        }
    }
}
