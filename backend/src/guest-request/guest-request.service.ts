import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GuestRequest, Prisma } from '@prisma/client';
import { DataMapper } from '../common/utils/data-mapper';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

import { NotificationService } from '../notification/notification.service';
import { TenantHelper } from '../common/utils/tenant-helper';
import { WhatsappService } from '../integrations/whatsapp/whatsapp.service';
import { TranslationService } from '../integrations/llm/translation.service';
import { WorkflowService } from '../integrations/whatsapp/workflow.service';

@Injectable()
export class GuestRequestService {
    private genAI: GoogleGenerativeAI | null = null;

    constructor(
        private prisma: PrismaService,
        private notificationService: NotificationService,
        private whatsappService: WhatsappService,
        private translationService: TranslationService,
        private configService: ConfigService,
        private workflowService: WorkflowService,
    ) {
        const apiKey = this.configService.get<string>('GEMINI_API_KEY');
        if (apiKey) this.genAI = new GoogleGenerativeAI(apiKey);
    }

    /**
     * Generates a status update message in the guest's original language using Gemini.
     * Falls back to a bilingual TR/EN message if AI is unavailable.
     */
    private async generateStatusMessage(
        status: 'in_progress' | 'resolved',
        guestName: string,
        department: string,
        trackingUrl: string,
        originalMessage: string,
        resolutionNotes?: string,
    ): Promise<string> {
        const fallbacks = {
            in_progress: `Sayın ${guestName} / Dear ${guestName},\nTalebinize başlanmıştır. / Your request is now being handled.\nDepartman / Dept: ${department}\n📋 ${trackingUrl}`,
            resolved: `Sayın ${guestName} / Dear ${guestName},\nTalebiniz çözümlenmiştir. / Your request has been resolved.${resolutionNotes ? `\n${resolutionNotes}` : ''}\n📋 ${trackingUrl} 🌟`,
        };

        if (!this.genAI) return fallbacks[status];

        try {
            const model = this.genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
            const statusLabel = status === 'in_progress' ? 'being handled by our team' : 'resolved';
            const resolvedPart = status === 'resolved' && resolutionNotes ? `Resolution note: ${resolutionNotes}` : '';

            const prompt = `You are a hotel concierge assistant. 
A guest originally wrote: "${originalMessage}"
Detect the language of that message and write a short, warm WhatsApp notification in the SAME LANGUAGE.
The notification should say their hotel request is now ${statusLabel}.
${resolvedPart}
Use their name: ${guestName}.
End with this tracking link on its own line: ${trackingUrl}
Max 250 characters total. Plain text only, no JSON.`;

            const result = await model.generateContent(prompt);
            const text = result.response.text().trim();
            return text || fallbacks[status];
        } catch (e) {
            return fallbacks[status];
        }
    }

    async create(data: any, user: any): Promise<GuestRequest> {
        // 1. Auto-translate
        if (data.originalMessage) {
            try {
                data.translatedMessage = await this.translationService.translateToTurkish(data.originalMessage);
                data.detectedLanguage = 'auto';
            } catch (error) {
                console.error('Translation failed:', error);
            }
        }

        const request = await this.prisma.guestRequest.create({
            data: {
                guestName: user.role === 'guest' ? user.name : data.guestName,
                roomNumber: user.role === 'guest' ? user.roomNumber : data.roomNumber,
                guestPhone: data.guestPhone,
                originalMessage: data.originalMessage,
                translatedMessage: data.translatedMessage,
                detectedLanguage: data.detectedLanguage,
                department: data.department,
                priority: data.priority || 'medium',
                source: user.role === 'guest' ? 'guest_portal' : (data.source || 'manual'),
                notes: data.notes,
                assignedToId: data.assignedToId,
                companyId: user.effectiveCompanyId || user.companyId
            }
        });

        // 2. WhatsApp Notification (Received)
        if (request.guestPhone) {
            await this.whatsappService.sendMessage(
                request.guestPhone,
                `Sayın ${request.guestName}, talebiniz alınmıştır: "${request.originalMessage}". Ekibimiz ilgileniyor.`
            );
        }

        // 3. Trigger REQUEST_CREATED workflow
        try {
            await this.workflowService.executeForEvent(
                request.companyId,
                'REQUEST_CREATED',
                {
                    guestName: request.guestName,
                    roomNumber: request.roomNumber,
                    department: request.department,
                    priority: request.priority,
                    message: request.originalMessage || '',
                    source: request.source || 'manual',
                },
                request.guestPhone || undefined,
                request.id,
            );
        } catch (error) {
            console.error('Workflow execution failed for REQUEST_CREATED:', error);
        }

        if (request.assignedToId) {
            await this.notificationService.create({
                userId: request.assignedToId,
                title: 'Yeni Misafir Talebi',
                message: `${request.roomNumber} no'lu odadan yeni bir talep atandı.`,
                type: 'guest_request',
            });
        }

        return DataMapper.mapToFrontend(request);
    }

    async findAll(query: any, user: any): Promise<any> {
        const { status, department, priority, search, page, limit, sortBy, sortOrder } = query;
        const where: Prisma.GuestRequestWhereInput = {};

        // Multi-tenancy isolation
        TenantHelper.applyCompanyFilter(where, user);

        // Role-based visibility enforcement
        if (user.role === 'technician') {
            where.assignedToId = user.id;
        } else if (user.role === 'customer') {
            if (user.roomNumber) where.roomNumber = user.roomNumber;
        } else if (user.role === 'guest') {
            if (user.roomNumber) {
                where.roomNumber = user.roomNumber;
            } else {
                return []; // Guests MUST have room number — flat array for backward compat
            }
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

        // Search across guest name, room number, and message
        if (search && search.trim()) {
            const s = search.trim();
            where.OR = [
                { guestName: { contains: s, mode: 'insensitive' } },
                { roomNumber: { contains: s, mode: 'insensitive' } },
                { originalMessage: { contains: s, mode: 'insensitive' } },
            ];
        }

        // Sorting
        const validSortFields = ['createdAt', 'guestName', 'roomNumber', 'department', 'priority', 'status'];
        const orderField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
        const orderDir = sortOrder === 'asc' ? 'asc' : 'desc';

        // Pagination
        const pageNum = Math.max(1, parseInt(page) || 1);
        const pageSize = Math.min(100, Math.max(1, parseInt(limit) || 20));
        const skip = (pageNum - 1) * pageSize;

        const [results, total] = await Promise.all([
            this.prisma.guestRequest.findMany({
                where,
                include: { assignedTo: true, company: { select: { name: true } } },
                orderBy: { [orderField]: orderDir },
                skip,
                take: pageSize,
            }),
            this.prisma.guestRequest.count({ where }),
        ]);

        return {
            data: DataMapper.mapToFrontend(results),
            total,
            page: pageNum,
            limit: pageSize,
            totalPages: Math.ceil(total / pageSize),
        };
    }

    /**
     * Public tracking endpoint — no auth required.
     * Returns limited data for the guest to see their request status.
     */
    async findByTrackingToken(token: string): Promise<any | null> {
        const result = await this.prisma.guestRequest.findUnique({
            where: { trackingToken: token },
            include: {
                assignedTo: { select: { name: true } },
                company: { select: { name: true } },
            },
        });

        if (!result) return null;

        return {
            status: result.status,
            department: result.department,
            priority: result.priority,
            guestName: result.guestName,
            roomNumber: result.roomNumber,
            originalMessage: result.originalMessage,
            aiSummary: result.aiSummary,
            createdAt: result.createdAt,
            updatedAt: result.updatedAt,
            resolvedAt: result.resolvedAt,
            resolutionNotes: result.resolutionNotes,
            assignedToName: result.assignedTo?.name || null,
            hotelName: result.company?.name || null,
        };
    }

    async findOne(id: string, user: any): Promise<any | null> {
        const where: Prisma.GuestRequestWhereInput = { id };

        TenantHelper.applyCompanyFilter(where, user);

        const result = await this.prisma.guestRequest.findFirst({
            where,
            include: { assignedTo: true },
        });

        return DataMapper.mapToFrontend(result);
    }

    async update(id: string, data: any, user: any): Promise<any> {
        const where: Prisma.GuestRequestWhereUniqueInput = { id };

        // Ensure isolation even in update
        const checkWhere: Prisma.GuestRequestWhereInput = { id };
        TenantHelper.applyCompanyFilter(checkWhere, user);
        if (user.role === 'guest') checkWhere.roomNumber = user.roomNumber;

        const check = await this.prisma.guestRequest.findFirst({ where: checkWhere });
        if (!check) throw new Error('Unauthorized or request not found');

        const oldRequest = await this.prisma.guestRequest.findUnique({ where: { id } });

        const request = await this.prisma.guestRequest.update({
            where: { id },
            data: {
                guestName: user.role === 'guest' ? undefined : data.guestName, // Guests can't change name
                roomNumber: user.role === 'guest' ? undefined : data.roomNumber, // Guests can't change room
                guestPhone: data.guestPhone,
                originalMessage: data.originalMessage,
                department: data.department,
                priority: user.role === 'guest' ? undefined : data.priority, // Guests can't change priority
                source: user.role === 'guest' ? undefined : data.source,
                notes: data.notes,
                assignedToId: user.role === 'guest' ? undefined : data.assignedToId,
                status: data.status,
                whatsappSent: data.whatsappSent
            },
        });

        if (data.assignedToId && data.assignedToId !== oldRequest?.assignedToId) {
            // Uygulama içi bildirim
            await this.notificationService.create({
                userId: data.assignedToId,
                title: 'Yeni Misafir Talebi',
                message: `${request.roomNumber} no'lu odadan yeni bir talep size atandı.`,
                type: 'guest_request',
            });

            // Atanan kişiye WhatsApp bildirimi
            const assignedUser = await this.prisma.user.findUnique({
                where: { id: data.assignedToId },
                select: { name: true, phone: true },
            });

            if (assignedUser?.phone) {
                const shortId = request.id.split('-')[0].toUpperCase();
                const priorityEmoji = request.priority === 'high' ? '🔴' : request.priority === 'medium' ? '🟡' : '🟢';
                const msg = [
                    `📋 *Yeni Talep Atandı* — #${shortId}`,
                    `👤 ${assignedUser.name || 'Ekip üyesi'}, size yeni bir talep atandı.`,
                    ``,
                    `Misafir: ${request.guestName} (Oda ${request.roomNumber})`,
                    `Departman: ${request.department}`,
                    `Öncelik: ${priorityEmoji} ${request.priority}`,
                    `Talep: "${(request.originalMessage || '').substring(0, 100)}"`,
                ].join('\n');

                await this.whatsappService.sendMessage(assignedUser.phone, msg).catch(() => {
                    // WhatsApp gönderilemese bile atama işlemi başarılı sayılır
                });
            }
        }

        const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:3000';
        const trackingUrl = `${frontendUrl}/track/${request.trackingToken}`;

        // WhatsApp Notification: in_progress — 24h pencere kontrolü ile
        if (data.status === 'in_progress' && oldRequest?.status !== 'in_progress' && request.guestPhone) {
            const msg = await this.generateStatusMessage(
                'in_progress',
                request.guestName,
                request.department,
                trackingUrl,
                oldRequest?.originalMessage || '',
            );
            // guestId'yi phone'dan bul (24h window kontrolü için)
            const msgRecord = await this.prisma.whatsappMessage.findFirst({
                where: { companyId: request.companyId },
                orderBy: { createdAt: 'desc' },
                select: { guestId: true },
            });
            if (msgRecord?.guestId) {
                await this.whatsappService.sendMessageSmart(request.guestPhone, msg, request.companyId, msgRecord.guestId);
            } else {
                await this.whatsappService.sendMessage(request.guestPhone, msg);
            }
        }

        // WhatsApp Notification: resolved — 24h pencere kontrolü ile
        if (data.status === 'resolved' && oldRequest?.status !== 'resolved' && request.guestPhone) {
            const msg = await this.generateStatusMessage(
                'resolved',
                request.guestName,
                request.department,
                trackingUrl,
                oldRequest?.originalMessage || '',
                data.resolutionNotes,
            );
            const msgRecord = await this.prisma.whatsappMessage.findFirst({
                where: { companyId: request.companyId },
                orderBy: { createdAt: 'desc' },
                select: { guestId: true },
            });
            if (msgRecord?.guestId) {
                await this.whatsappService.sendMessageSmart(request.guestPhone, msg, request.companyId, msgRecord.guestId);
            } else {
                await this.whatsappService.sendMessage(request.guestPhone, msg);
            }


            // Trigger REQUEST_RESOLVED workflow
            try {
                await this.workflowService.executeForEvent(
                    request.companyId,
                    'REQUEST_RESOLVED',
                    {
                        guestName: request.guestName,
                        roomNumber: request.roomNumber,
                        department: request.department,
                        resolutionNotes: data.resolutionNotes || '',
                        trackingUrl,
                    },
                    request.guestPhone,
                    request.id,
                );
            } catch (error) {
                console.error('Workflow execution failed for REQUEST_RESOLVED:', error);
            }
        }

        return request;
    }

    async remove(id: string, user: any): Promise<GuestRequest> {
        const where: Prisma.GuestRequestWhereInput = { id };
        TenantHelper.applyCompanyFilter(where, user);
        if (user.role === 'guest') where.roomNumber = user.roomNumber;

        const check = await this.prisma.guestRequest.findFirst({ where });
        if (!check) throw new Error('Unauthorized or request not found');

        return this.prisma.guestRequest.delete({ where: { id } });
    }

    async getStats(period: string = 'daily', user: any): Promise<any> {
        const now = new Date();
        let startDate = new Date();

        switch (period) {
            case 'daily':
                startDate.setHours(0, 0, 0, 0);
                break;
            case 'weekly':
                startDate.setDate(now.getDate() - 7);
                break;
            case 'monthly':
                startDate.setMonth(now.getMonth() - 1);
                break;
            default:
                startDate.setHours(0, 0, 0, 0);
        }

        const where: Prisma.GuestRequestWhereInput = {
            createdAt: { gte: startDate }
        };

        TenantHelper.applyCompanyFilter(where, user);

        const [total, pending, inProgress, resolved, byDept, byPriority] = await Promise.all([
            this.prisma.guestRequest.count({ where }),
            this.prisma.guestRequest.count({ where: { ...where, status: 'pending' } }),
            this.prisma.guestRequest.count({ where: { ...where, status: 'in_progress' } }),
            this.prisma.guestRequest.count({ where: { ...where, status: 'resolved' } }),
            this.prisma.guestRequest.groupBy({
                by: ['department'],
                where,
                _count: { _all: true }
            }),
            this.prisma.guestRequest.groupBy({
                by: ['priority'],
                where,
                _count: { _all: true }
            })
        ]);

        // Calculate average resolution time
        const resolvedRequests = await this.prisma.guestRequest.findMany({
            where: {
                ...where,
                status: 'resolved',
                resolvedAt: { not: null }
            },
            select: { createdAt: true, resolvedAt: true }
        });

        let totalTime = 0;
        resolvedRequests.forEach(req => {
            if (req.resolvedAt) {
                totalTime += req.resolvedAt.getTime() - req.createdAt.getTime();
            }
        });

        const avgResolutionTime = resolvedRequests.length > 0
            ? Math.round(totalTime / resolvedRequests.length / (1000 * 60 * 60)) // in hours
            : 0;

        return {
            totalRequests: total,
            pendingRequests: pending,
            inProgressRequests: inProgress,
            resolvedRequests: resolved,
            avgResolutionTimeHours: avgResolutionTime,
            byDepartment: byDept.reduce((acc, curr) => ({ ...acc, [curr.department]: curr._count._all }), {}),
            byPriority: byPriority.reduce((acc, curr) => ({ ...acc, [curr.priority]: curr._count._all }), {})
        };
    }
}
