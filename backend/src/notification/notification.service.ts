import { Injectable, forwardRef, Inject } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Notification, Prisma } from '@prisma/client';
import { NotificationGateway } from './notification.gateway';

@Injectable()
export class NotificationService {
    constructor(
        private prisma: PrismaService,
        @Inject(forwardRef(() => NotificationGateway))
        private notificationGateway: NotificationGateway,
    ) { }

    async create(data: Prisma.NotificationUncheckedCreateInput): Promise<Notification> {
        const notification = await this.prisma.notification.create({ data });

        // Push via WebSocket immediately after DB insert
        try {
            this.notificationGateway.emitToUser(notification.userId, {
                id: notification.id,
                title: notification.title,
                message: notification.message,
                type: notification.type,
                isRead: notification.isRead,
                createdAt: notification.createdAt,
            });
        } catch {
            // Gateway may not be ready on startup — fail silently
        }

        return notification;
    }

    async findAllForUser(userId: string): Promise<any[]> {
        const notifications = await this.prisma.notification.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        });
        return notifications.map(n => ({
            ...n,
            is_read: n.isRead,
            created_at: n.createdAt,
            notification_type: n.type,
        }));
    }

    async markAsRead(id: string): Promise<Notification> {
        return this.prisma.notification.update({
            where: { id },
            data: { isRead: true },
        });
    }

    async markAllAsRead(userId: string): Promise<Prisma.BatchPayload> {
        return this.prisma.notification.updateMany({
            where: { userId, isRead: false },
            data: { isRead: true },
        });
    }
}
