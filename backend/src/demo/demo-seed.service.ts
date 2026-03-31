import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import {
    DEMO_ASSETS, DEMO_INVENTORY, DEMO_GUESTS, DEMO_RESERVATIONS,
    DEMO_MENU_ITEMS, DEMO_REVIEWS, DEMO_GUEST_REQUESTS, DEMO_TICKETS,
    DEMO_SURVEY, DEMO_BAR_STOCK, DEMO_PROPOSALS, DEMO_WHATSAPP_MESSAGES,
    daysLater,
} from './demo-data';

@Injectable()
export class DemoSeedService {
    private readonly logger = new Logger(DemoSeedService.name);

    constructor(private prisma: PrismaService) { }

    /**
     * Seeds all demo data for the given company and admin user.
     * Called synchronously after company + admin user creation.
     */
    async seed(companyId: string, adminUserId: string): Promise<void> {
        this.logger.log(`Seeding demo data for company: ${companyId}`);

        // Create a technician user for ticket assignments
        const techPassword = await bcrypt.hash('Tech2024!', 10);
        const tech = await this.prisma.user.create({
            data: {
                name: 'Mehmet Teknik',
                email: `tech-${Date.now()}@demo-orwion.com`,
                password: techPassword,
                role: 'technician',
                companyId,
            },
        });

        // 1 — Assets
        const assets = await Promise.all(
            DEMO_ASSETS.map(a => this.prisma.asset.create({ data: { ...a, companyId } }))
        );

        // 2 — Inventory
        await Promise.all(
            DEMO_INVENTORY.map(i => this.prisma.inventoryItem.create({ data: { ...i, companyId } }))
        );

        // 3 — Guests + Reservations (new structure)
        const guests: any[] = [];
        for (const g of DEMO_GUESTS) {
            const { reservation, ...guestData } = g;
            const guest = await this.prisma.guest.create({ data: { ...guestData, companyId } });
            await this.prisma.guestReservation.create({
                data: {
                    guestId: guest.id,
                    companyId,
                    ...reservation,
                    status: 'active',
                },
            });
            guests.push(guest);
        }

        // 4 — Reservations
        await Promise.all(
            DEMO_RESERVATIONS.map(r => this.prisma.reservation.create({ data: { ...r, companyId } }))
        );

        // 5 — Menu items
        await Promise.all(
            DEMO_MENU_ITEMS.map(m => this.prisma.menuItem.create({ data: { ...m, companyId } }))
        );

        // 6 — Reviews
        await Promise.all(
            DEMO_REVIEWS.map(r => this.prisma.review.create({ data: { ...r, companyId } }))
        );

        // 7 — Guest Requests
        await Promise.all(
            DEMO_GUEST_REQUESTS.map((req, i) => this.prisma.guestRequest.create({
                data: {
                    ...req,
                    companyId,
                    assignedToId: i % 3 === 0 ? tech.id : null,
                    resolutionNotes: req.status === 'completed' ? 'Talep başarıyla karşılandı.' : null,
                },
            }))
        );

        // 8 — Tickets (linked to assets for realism)
        await Promise.all(
            DEMO_TICKETS.map((t, i) => this.prisma.ticket.create({
                data: {
                    ...t,
                    companyId,
                    createdById: adminUserId,
                    assignedToId: tech.id,
                    assetId: assets[i % assets.length]?.id || null,
                    resolutionNotes: t.status === 'completed' ? 'Sorun giderildi ve test edildi.' : null,
                },
            }))
        );

        // 9 — Bar + Stock
        const bar = await this.prisma.bar.create({
            data: {
                name: DEMO_BAR_STOCK.barName,
                slug: 'ana-bar',
                icon: 'Wine',
                isActive: true,
                order: 0,
                location: DEMO_BAR_STOCK.barLocation,
                companyId,
            },
        });
        await this.prisma.barStock.create({
            data: {
                barId: bar.id,
                date: new Date().toISOString().split('T')[0],
                euroRate: 35.5,
                items: DEMO_BAR_STOCK.items,   // already JSON.stringify'd in demo-data.ts
                updatedById: adminUserId,
            },
        });

        // 10 — Survey with questions and sample responses
        const survey = await this.prisma.survey.create({
            data: {
                title: DEMO_SURVEY.title,
                description: DEMO_SURVEY.description,
                isActive: true,
                companyId,
            },
        });

        const questions = await Promise.all(
            DEMO_SURVEY.questions.map(q =>
                this.prisma.surveyQuestion.create({ data: { ...q, surveyId: survey.id } })
            )
        );

        // Seed 15 realistic survey responses
        const sampleRatings = [5, 4, 5, 5, 4, 3, 5, 5, 4, 5, 4, 5, 5, 3, 4];
        for (let i = 0; i < 15; i++) {
            const guest = guests[i % guests.length];
            for (const q of questions) {
                await this.prisma.surveyResponse.create({
                    data: {
                        surveyId: survey.id,
                        questionId: q.id,
                        guestId: guest.id,
                        roomNumber: DEMO_GUESTS[i % DEMO_GUESTS.length]?.reservation?.roomNumber || '-',
                        rating: sampleRatings[(i + q.order) % sampleRatings.length],
                    },
                });
            }
        }

        // 11 — Proposals
        await Promise.all(
            DEMO_PROPOSALS.map(p => this.prisma.proposal.create({
                data: {
                    ...p,
                    companyId,
                    createdById: adminUserId,
                    validUntil: daysLater(30),
                },
            }))
        );

        // 12 — Notifications (sample onboarding messages)
        await Promise.all([
            this.prisma.notification.create({
                data: { userId: adminUserId, title: 'Demo Hesabınıza Hoş Geldiniz! 🎉', message: 'Orwion CRM\'i keşfetmeye başlayabilirsiniz. Tüm modüller demo verilerle dolu.', type: 'info' },
            }),
            this.prisma.notification.create({
                data: { userId: adminUserId, title: 'Yeni Misafir İsteği', message: 'Thomas Müller (418) klima arızası bildirdi. Teknik ekip yönlendirildi.', type: 'guest_request' },
            }),
            this.prisma.notification.create({
                data: { userId: adminUserId, title: 'Teklif Görüntülendi', message: 'Yıllık Teknik Servis teklifi müşteri tarafından görüntülendi.', type: 'proposal' },
            }),
        ]);

        // 13 — WhatsApp Conversations + Messages
        for (const convData of DEMO_WHATSAPP_MESSAGES) {
            const guest = guests[convData.guestIndex];
            if (!guest) continue;

            const lastMsg = convData.messages[convData.messages.length - 1];
            const lastMsgTime = new Date(Date.now() - lastMsg.minutesBefore * 60000);

            const conversation = await this.prisma.whatsappConversation.create({
                data: {
                    companyId,
                    guestId: guest.id,
                    lastMessageAt: lastMsgTime,
                    status: 'active',
                },
            });

            for (const msg of convData.messages) {
                await this.prisma.whatsappMessage.create({
                    data: {
                        companyId,
                        guestId: guest.id,
                        conversationId: conversation.id,
                        direction: msg.direction,
                        content: msg.content,
                        status: 'delivered',
                        createdAt: new Date(Date.now() - msg.minutesBefore * 60000),
                    },
                });
            }
        }

        // 14 — Audit Logs
        // CLS context is unavailable during seed runs (no HTTP request), so we write directly.
        const adminUser = await this.prisma.user.findUnique({ where: { id: adminUserId }, select: { name: true } });
        const adminLabel = adminUser?.name || 'Demo Admin';

        await this.prisma.auditLog.createMany({
            data: [
                { action: 'CREATE', entity: 'Guest', description: '"Ahmet Yılmaz" adlı Misafir oluşturuldu', userId: adminUserId, userName: adminLabel, companyId, createdAt: new Date(Date.now() - 7200000) },
                { action: 'CREATE', entity: 'Guest', description: '"Marie Dupont" adlı Misafir oluşturuldu', userId: adminUserId, userName: adminLabel, companyId, createdAt: new Date(Date.now() - 7100000) },
                { action: 'CREATE', entity: 'Ticket', description: '"418 No\'lu Oda Klima Arızası" adlı Servis Talebi oluşturuldu', userId: adminUserId, userName: adminLabel, companyId, createdAt: new Date(Date.now() - 6500000) },
                { action: 'UPDATE', entity: 'Ticket', description: '"Lobi WiFi Kapsama Düşüklüğü" adlı Servis Talebi güncellendi', userId: tech.id, userName: 'Mehmet Teknik', companyId, createdAt: new Date(Date.now() - 6000000) },
                { action: 'CREATE', entity: 'GuestRequest', description: '"Mehmet Kaya" adlı Misafir İsteği oluşturuldu', userId: adminUserId, userName: adminLabel, companyId, createdAt: new Date(Date.now() - 5500000) },
                { action: 'UPDATE', entity: 'GuestRequest', description: '"Ahmet Yılmaz" adlı Misafir İsteği güncellendi', userId: tech.id, userName: 'Mehmet Teknik', companyId, createdAt: new Date(Date.now() - 5000000) },
                { action: 'CREATE', entity: 'Reservation', description: '"Ahmet Yılmaz" adlı Rezervasyon oluşturuldu', userId: adminUserId, userName: adminLabel, companyId, createdAt: new Date(Date.now() - 4500000) },
                { action: 'CREATE', entity: 'Guest', description: '"Thomas Müller" adlı Misafir oluşturuldu', userId: adminUserId, userName: adminLabel, companyId, createdAt: new Date(Date.now() - 4000000) },
                { action: 'CREATE', entity: 'Proposal', description: '"Yıllık Teknik Servis & Bakım Sözleşmesi" adlı Teklif oluşturuldu', userId: adminUserId, userName: adminLabel, companyId, createdAt: new Date(Date.now() - 3500000) },
                { action: 'UPDATE', entity: 'Proposal', description: '"Yıllık Teknik Servis & Bakım Sözleşmesi" adlı Teklif güncellendi', userId: adminUserId, userName: adminLabel, companyId, createdAt: new Date(Date.now() - 3000000) },
                { action: 'CREATE', entity: 'BarStock', description: '"Ana Bar" tarihli Bar Stoku oluşturuldu', userId: adminUserId, userName: adminLabel, companyId, createdAt: new Date(Date.now() - 2500000) },
                { action: 'UPDATE', entity: 'Ticket', description: '"Ana Asansör Yavaşlık Şikayeti" adlı Servis Talebi güncellendi', userId: tech.id, userName: 'Mehmet Teknik', companyId, createdAt: new Date(Date.now() - 2000000) },
                { action: 'CREATE', entity: 'Guest', description: '"Carlos García" adlı Misafir oluşturuldu', userId: adminUserId, userName: adminLabel, companyId, createdAt: new Date(Date.now() - 1500000) },
                { action: 'UPDATE', entity: 'GuestRequest', description: '"Yuki Tanaka" adlı Misafir İsteği güncellendi', userId: tech.id, userName: 'Mehmet Teknik', companyId, createdAt: new Date(Date.now() - 900000) },
                { action: 'CREATE', entity: 'Reservation', description: '"Carlos García" adlı Rezervasyon oluşturuldu', userId: adminUserId, userName: adminLabel, companyId, createdAt: new Date(Date.now() - 600000) },
            ],
        });

        this.logger.log(`Demo seed completed for company: ${companyId}`);
    }
}
