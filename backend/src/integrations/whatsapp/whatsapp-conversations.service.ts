import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { WhatsappService } from './whatsapp.service';
import { WhatsappTemplateService } from './whatsapp-template.service';
import { TenantHelper } from '../../common/utils/tenant-helper';

@Injectable()
export class WhatsappConversationsService {
    constructor(
        private prisma: PrismaService,
        private whatsappService: WhatsappService,
        private templateService: WhatsappTemplateService
    ) { }

    async getConversations(user: any) {
        const where = TenantHelper.applyCompanyFilter({}, user);
        const conversations = await this.prisma.whatsappConversation.findMany({
            where,
            include: {
                guest: {
                    select: {
                        id: true, name: true, phone: true, language: true,
                        company: { select: { name: true } },
                        reservations: {
                            where: { status: 'active' },
                            orderBy: { checkInDate: 'desc' as const },
                            take: 1,
                            select: { roomNumber: true, checkInDate: true, checkOutDate: true },
                        },
                    }
                },
                messages: {
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                    select: { content: true, direction: true },
                },
            },
            orderBy: { lastMessageAt: 'desc' }
        });

        return conversations.map(c => ({
            ...c,
            guest: {
                ...c.guest,
                roomNumber: (c.guest as any).reservations?.[0]?.roomNumber || '-',
            },
            lastMessagePreview: c.messages?.[0]
                ? `${c.messages[0].direction === 'outbound' ? 'Sen: ' : ''}${c.messages[0].content?.substring(0, 80) || ''}`
                : null,
            messages: undefined,
        }));
    }

    async getMessages(user: any, guestId: string) {
        const where: any = { guestId };
        TenantHelper.applyCompanyFilter(where, user);
        return this.prisma.whatsappMessage.findMany({
            where,
            orderBy: { createdAt: 'asc' }
        });
    }

    async sendMessage(companyId: string, guestId: string, content: string) {
        // Enforce 24-hour rule
        const conversation = await this.prisma.whatsappConversation.findUnique({
            where: { companyId_guestId: { companyId, guestId } }
        });

        if (!conversation) {
            throw new NotFoundException('Bu misafirle henüz bir konuşma başlatılmadı veya bulunamadı.');
        }

        const now = new Date();
        const diffInMs = now.getTime() - conversation.lastMessageAt.getTime();
        const diffInHours = diffInMs / (1000 * 60 * 60);

        if (diffInHours > 24) {
            throw new ForbiddenException('24 Saat Kuralı İhlali: Misafirin son mesajının üzerinden 24 saatten fazla zaman geçmiş. Sadece şablon mesajları gönderebilirsiniz.');
        }

        const guest = await this.prisma.guest.findUnique({ where: { id: guestId } });
        if (!guest || !guest.phone) {
            throw new NotFoundException('Misafire ait telefon numarası bulunamadı.');
        }

        const sid = await this.whatsappService.sendMessage(guest.phone, content, companyId, guestId);
        if (!sid) {
            throw new Error('Mesaj gönderilemedi, lütfen servis bağlantısını kontrol edin.');
        }

        return { success: true, sid };
    }

    async markAsRead(companyId: string, guestId: string) {
        // Mark all unread inbound messages as read
        await this.prisma.whatsappMessage.updateMany({
            where: {
                companyId,
                guestId,
                direction: 'inbound',
                isReadByStaff: false,
            },
            data: { isReadByStaff: true },
        });

        // Reset conversation unread count
        await this.prisma.whatsappConversation.updateMany({
            where: { companyId, guestId },
            data: { unreadCount: 0 },
        });

        return { success: true };
    }

    async sendTemplate(companyId: string, guestId: string, templateId: string, languageId: string, variables: Record<string, string>) {
        // Find the valid translation to send
        const translation = await this.prisma.whatsappTemplateTranslation.findFirst({
            where: {
                id: languageId,
                templateId: templateId,
                template: { companyId }
            }
        });

        if (!translation || !translation.twilioTemplateId) {
            throw new NotFoundException('Şablon çevirisi bulunamadı veya onaylanmamış.');
        }

        const guest = await this.prisma.guest.findUnique({ where: { id: guestId } });
        if (!guest || !guest.phone) {
            throw new NotFoundException('Misafire ait telefon numarası bulunamadı.');
        }

        // Compile message body for storage
        let compiledBody = translation.content;
        for (const [key, value] of Object.entries(variables)) {
            const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
            compiledBody = compiledBody.replace(regex, value || '');
        }

        const sid = await this.whatsappService.sendTemplateMessage(
            guest.phone,
            translation.twilioTemplateId,
            variables,
            companyId,
            guestId,
            compiledBody
        );

        if (!sid) {
            throw new Error('Şablon mesaj gönderilemedi.');
        }

        return { success: true, sid };
    }

    async toggleAi(companyId: string, guestId: string, aiEnabled: boolean) {
        await this.prisma.whatsappConversation.update({
            where: { companyId_guestId: { companyId, guestId } },
            data: { aiEnabled },
        });
        return { success: true, aiEnabled };
    }
}
