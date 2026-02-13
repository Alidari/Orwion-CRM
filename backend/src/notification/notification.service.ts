import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Notification, Prisma } from '@prisma/client';

@Injectable()
export class NotificationService {
    constructor(private prisma: PrismaService) { }

    async create(data: Prisma.NotificationUncheckedCreateInput): Promise<Notification> {
        console.log('Creating notification:', JSON.stringify(data));
        return this.prisma.notification.create({
            data,
        });
    }

    async findAllForUser(userId: string): Promise<any[]> {
        console.log('Fetching notifications for user:', userId);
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
