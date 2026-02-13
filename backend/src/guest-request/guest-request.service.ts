import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GuestRequest, Prisma } from '@prisma/client';
import { DataMapper } from '../common/utils/data-mapper';

import { NotificationService } from '../notification/notification.service';
import { WhatsappService } from '../integrations/whatsapp/whatsapp.service';
import { TranslationService } from '../integrations/llm/translation.service';

@Injectable()
export class GuestRequestService {
    private readonly mapper = {
        guest_name: 'guestName',
        room_number: 'roomNumber',
        guest_phone: 'guestPhone',
        original_message: 'originalMessage',
        translated_message: 'translatedMessage',
        detected_language: 'detectedLanguage',
        assigned_to: 'assignedToId',
    };
    constructor(
        private prisma: PrismaService,
        private notificationService: NotificationService,
        private whatsappService: WhatsappService,
        private translationService: TranslationService,
    ) { }

    private mapToFrontend(request: any) {
        if (!request) return null;
        return {
            ...request,
            guest_name: request.guestName,
            room_number: request.roomNumber,
            guest_phone: request.guestPhone,
            original_message: request.originalMessage,
            translated_message: request.translatedMessage,
            detected_language: request.detectedLanguage,
            assigned_to: request.assignedToId,
            assigned_to_name: request.assignedTo ? request.assignedTo.name : undefined,
            created_at: request.createdAt,
            updated_at: request.updatedAt,
            whatsapp_sent: request.whatsappSent,
        };
    }

    async create(data: any): Promise<GuestRequest> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        // 1. Auto-translate
        if (cleanData.originalMessage) {
            try {
                cleanData.translatedMessage = await this.translationService.translateToTurkish(cleanData.originalMessage);
                cleanData.detectedLanguage = 'auto';
            } catch (error) {
                console.error('Translation failed:', error);
            }
        }

        const request = await this.prisma.guestRequest.create({
            data: cleanData,
        });

        // 2. WhatsApp Notification (Received)
        if (cleanData.guestPhone) {
            await this.whatsappService.sendMessage(
                cleanData.guestPhone,
                `Sayın ${cleanData.guestName}, talebiniz alınmıştır: "${cleanData.originalMessage}". Ekibimiz ilgileniyor.`
            );
        }

        if (cleanData.assignedToId) {
            await this.notificationService.create({
                userId: cleanData.assignedToId,
                title: 'Yeni Misafir Talebi',
                message: `${request.roomNumber} no'lu odadan yeni bir talep atandı.`,
                type: 'guest_request',
            });
        }

        return this.mapToFrontend(request);
    }

    async findAll(query: any, user: any): Promise<any[]> {
        const { status, department, priority } = query;
        const where: Prisma.GuestRequestWhereInput = {};

        // Role-based visibility enforcement
        if (user.role === 'technician') {
            where.assignedToId = user.id;
        } else if (user.role === 'customer') {
            // Customers usually shouldn't see guest requests unless they are from their room?
            // For now, let's assume they shouldn't see any unless intended.
            // If they have a roomNumber, we could filter by that.
            if (user.roomNumber) where.roomNumber = user.roomNumber;
            else return [];
        }

        if (status) {
            where.status = status;
        }
        if (department) {
            where.department = department;
        }
        if (priority) {
            where.priority = priority;
        }

        const requests = await this.prisma.guestRequest.findMany({
            where,
            include: { assignedTo: true },
            orderBy: { createdAt: 'desc' },
        });

        return requests.map(req => this.mapToFrontend(req));
    }

    async findOne(id: string): Promise<any | null> {
        const request = await this.prisma.guestRequest.findUnique({
            where: { id },
            include: { assignedTo: true },
        });
        return this.mapToFrontend(request);
    }

    async update(id: string, data: any): Promise<GuestRequest> {
        const cleanData = DataMapper.mapAndClean(data, this.mapper);
        const oldRequest = await this.prisma.guestRequest.findUnique({ where: { id } });

        const request = await this.prisma.guestRequest.update({
            where: { id },
            data: cleanData,
        });

        if (cleanData.assignedToId && cleanData.assignedToId !== oldRequest?.assignedToId) {
            await this.notificationService.create({
                userId: cleanData.assignedToId,
                title: 'Yeni Misafir Talebi',
                message: `${request.roomNumber} no'lu odadan yeni bir talep size atandı.`,
                type: 'guest_request',
            });
        }

        // 3. WhatsApp Notification (Resolved)
        if (cleanData.status === 'resolved' && oldRequest?.status !== 'resolved' && request.guestPhone) {
            await this.whatsappService.sendMessage(
                request.guestPhone,
                `Sayın ${request.guestName}, talebiniz çözümlenmiştir. İyi tatiller dileriz.`
            );
        }

        return this.mapToFrontend(request);
    }

    async remove(id: string): Promise<GuestRequest> {
        return this.prisma.guestRequest.delete({ where: { id } });
    }
}
