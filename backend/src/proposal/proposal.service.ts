import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Proposal, Prisma } from '@prisma/client';
import { DataMapper } from '../common/utils/data-mapper';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class ProposalService {
    private readonly mapper = {
        company_id: 'companyId',
        created_by: 'createdById',
    };
    constructor(private prisma: PrismaService) { }

    async create(data: any, user: any): Promise<Proposal> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);

        // If admin provides a companyId, use it. Otherwise use user's companyId.
        if (user.role !== 'admin' || !cleanData.companyId) {
            cleanData.companyId = user.companyId;
        }

        cleanData.createdById = user.id;

        if (cleanData.lineItems && typeof cleanData.lineItems !== 'string') {
            cleanData.lineItems = JSON.stringify(cleanData.lineItems);
        }

        return this.prisma.proposal.create({ data: cleanData });
    }

    async findAll(query: any, user: any): Promise<Proposal[]> {
        const { status } = query;
        const where: Prisma.ProposalWhereInput = {};

        TenantHelper.applyCompanyFilter(where, user);

        if (user.role === 'admin' && (query.companyId || query.company_id)) {
            where.companyId = query.companyId || query.company_id;
        }

        if (status) {
            where.status = status;
        }

        const proposals = await this.prisma.proposal.findMany({
            where,
            include: {
                company: true,
                createdBy: { select: { id: true, name: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        return proposals.map(p => {
            const proposal = p as any;
            if (proposal.lineItems && typeof proposal.lineItems === 'string') {
                try {
                    proposal.lineItems = JSON.parse(proposal.lineItems);
                } catch (e) {
                    proposal.lineItems = [];
                }
            }
            return proposal;
        });
    }

    async findOne(id: string, user: any): Promise<Proposal | null> {
        const where: Prisma.ProposalWhereInput = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const proposal = await this.prisma.proposal.findFirst({
            where,
            include: {
                company: true,
                createdBy: {
                    include: { company: true }
                }
            },
        }) as any;

        if (proposal && typeof proposal.lineItems === 'string') {
            try {
                proposal.lineItems = JSON.parse(proposal.lineItems);
            } catch (e) {
                proposal.lineItems = [];
            }
        }

        return proposal;
    }

    async update(id: string, data: any, user: any): Promise<Proposal> {
        console.log(`[PROPOSAL] Updating proposal ${id}. Raw data:`, JSON.stringify(data));
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        console.log(`[PROPOSAL] Cleaned data:`, JSON.stringify(cleanData));

        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        if (user.role !== 'admin' && cleanData.companyId) {
            delete cleanData.companyId;
        }

        const check = await this.prisma.proposal.findFirst({ where });
        if (!check) throw new Error('Proposal not found');

        if (cleanData.lineItems && typeof cleanData.lineItems !== 'string') {
            console.log(`[PROPOSAL] Stringifying lineItems for update`);
            cleanData.lineItems = JSON.stringify(cleanData.lineItems);
        }

        const updated = await this.prisma.proposal.update({
            where: { id: check.id },
            data: cleanData,
        });

        console.log(`[PROPOSAL] Update successful`);
        return updated;
    }

    async remove(id: string, user: any): Promise<Proposal> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);
        const check = await this.prisma.proposal.findFirst({ where });
        if (!check) throw new Error('Proposal not found');

        return this.prisma.proposal.delete({ where: { id: check.id } });
    }

    async exportPdf(id: string, user: any): Promise<Buffer> {
        const proposal: any = await this.findOne(id, user);
        if (!proposal) throw new Error('Teklif bulunamadı');

        const pdfmake = require('pdfmake');
        const path = require('path');
        const axios = require('axios');

        // Font defined like bar-stock example
        pdfmake.fonts = {
            Roboto: {
                normal: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-Regular.ttf'),
                bold: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-Medium.ttf'),
                italics: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-Italic.ttf'),
                bolditalics: path.resolve(process.cwd(), 'node_modules/pdfmake/fonts/Roboto/Roboto-MediumItalic.ttf')
            }
        };

        const items = proposal.lineItems as unknown as any[];
        const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
        const discountAmount = subtotal * (proposal.discountPercent / 100);
        const taxable = subtotal - discountAmount;
        const taxAmount = taxable * (proposal.taxPercent / 100);
        const total = taxable + taxAmount;

        const sellerCompany = proposal.createdBy?.company || proposal.company;
        const buyerCompany = proposal.company;

        let logoBase64: any = null;
        if (sellerCompany.logoUrl) {
            try {
                const logoUrl = sellerCompany.logoUrl.startsWith('http')
                    ? sellerCompany.logoUrl
                    : `${process.env.VITE_BACKEND_URL || 'http://localhost:8001'}/api/files/${sellerCompany.logoUrl}`;

                console.log(`[PDF] Attempting to fetch seller logo: ${logoUrl}`);
                const response = await axios.get(logoUrl, { responseType: 'arraybuffer', timeout: 5000 });
                const contentType = response.headers['content-type'] || '';
                let imageBuffer = Buffer.from(response.data, 'binary');

                const sharp = require('sharp');

                // If it's webp, convert it to png using sharp to support pdfmake
                if (contentType.includes('webp')) {
                    console.log(`[PDF] WebP detected for seller logo, converting to PNG...`);
                    imageBuffer = await sharp(imageBuffer).png().toBuffer();
                    logoBase64 = `data:image/png;base64,${imageBuffer.toString('base64')}`;
                } else if (contentType.includes('png') || contentType.includes('jpeg') || contentType.includes('jpg')) {
                    logoBase64 = `data:${contentType};base64,${imageBuffer.toString('base64')}`;
                }
            } catch (e: any) {
                console.error('[PDF] Seller logo processing failed:', e.message);
            }
        }

        const docDefinition: any = {
            content: [
                {
                    columns: [
                        logoBase64 ? { image: logoBase64, width: 80 } : { text: sellerCompany.name, bold: true, fontSize: 16, color: '#2e7d32' },
                        {
                            stack: [
                                { text: 'TEKLİF FORMU', style: 'header', alignment: 'right' },
                                { text: `Tarih: ${new Date(proposal.createdAt).toLocaleDateString('tr-TR')}`, alignment: 'right', fontSize: 10 },
                                { text: `Teklif No: #${proposal.id.slice(0, 8).toUpperCase()}`, alignment: 'right', fontSize: 10 }
                            ]
                        }
                    ]
                },
                { canvas: [{ type: 'line', x1: 0, y1: 5, x2: 515, y2: 5, lineWidth: 1, lineColor: '#eeeeee' }], margin: [0, 10, 0, 20] },
                {
                    columns: [
                        {
                            stack: [
                                { text: 'TEKLİF HAZIRLAYAN (SATICI):', style: 'label' },
                                { text: sellerCompany.name, bold: true },
                                { text: proposal.createdBy?.name || '', fontSize: 10 },
                                { text: proposal.createdBy?.email || '', fontSize: 9 }
                            ]
                        },
                        {
                            stack: [
                                { text: 'TEKLİF SUNULAN (ALICI):', style: 'label', alignment: 'right' },
                                { text: buyerCompany.name, bold: true, alignment: 'right' },
                                { text: buyerCompany.email || '', fontSize: 9, alignment: 'right' }
                            ]
                        }
                    ]
                },
                { text: `Konu: ${proposal.title}`, style: 'subheader', margin: [0, 20, 0, 10] },
                {
                    table: {
                        headerRows: 1,
                        widths: ['*', 'auto', 'auto', 'auto'],
                        body: [
                            [
                                { text: 'Açıklama', style: 'tableHeader' },
                                { text: 'Miktar', style: 'tableHeader', alignment: 'center' },
                                { text: 'Birim Fiyat', style: 'tableHeader', alignment: 'right' },
                                { text: 'Toplam', style: 'tableHeader', alignment: 'right' }
                            ],
                            ...items.map(item => [
                                { text: item.description },
                                { text: item.quantity.toString(), alignment: 'center' },
                                { text: item.unitPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' TL', alignment: 'right' },
                                { text: (item.quantity * item.unitPrice).toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' TL', alignment: 'right' }
                            ])
                        ]
                    },
                    layout: 'lightHorizontalLines'
                },
                {
                    margin: [0, 20, 0, 0],
                    columns: [
                        { text: '', width: '*' },
                        {
                            width: 200,
                            table: {
                                widths: ['*', 'auto'],
                                body: [
                                    ['Ara Toplam:', { text: subtotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' TL', alignment: 'right' }],
                                    [`İndirim (%${proposal.discountPercent}):`, { text: '-' + discountAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' TL', alignment: 'right', color: 'red' }],
                                    [`KDV (%${proposal.taxPercent}):`, { text: taxAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' TL', alignment: 'right' }],
                                    [{ text: 'GENEL TOPLAM:', bold: true, fontSize: 13 }, { text: total.toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' TL', alignment: 'right', bold: true, fontSize: 13, color: '#2e7d32' }]
                                ]
                            },
                            layout: 'noBorders'
                        }
                    ]
                },
                {
                    stack: [
                        { text: 'NOTLAR:', style: 'label', margin: [0, 30, 0, 5] },
                        { text: proposal.notes || 'Herhangi bir not bulunmamaktadır.', fontSize: 10, italic: true }
                    ]
                },
                {
                    text: proposal.validUntil ? `* Bu teklif ${new Date(proposal.validUntil).toLocaleDateString('tr-TR')} tarihine kadar geçerlidir.` : '',
                    fontSize: 9,
                    color: '#666666',
                    margin: [0, 30, 0, 0]
                }
            ],
            styles: {
                header: { fontSize: 20, bold: true, color: '#2e7d32' },
                subheader: { fontSize: 14, bold: true, margin: [0, 10, 0, 5] },
                label: { fontSize: 8, color: '#666666', bold: true, margin: [0, 0, 0, 2] },
                tableHeader: { bold: true, fontSize: 11, color: 'white', fillColor: '#2e7d32', margin: [0, 3, 0, 3] }
            },
            defaultStyle: { font: 'Roboto' }
        };

        const doc = pdfmake.createPdf(docDefinition);
        return await doc.getBuffer();
    }
}
