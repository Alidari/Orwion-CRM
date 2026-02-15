import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Guest } from '@prisma/client';
import { WhatsappService } from '../integrations/whatsapp/whatsapp.service';

@Injectable()
export class GuestsService {
    constructor(
        private prisma: PrismaService,
        private whatsappService: WhatsappService,
    ) { }

    async findAll(user: any, search?: string): Promise<Guest[]> {
        const where: any = {};

        if (user.role !== 'admin') {
            where.companyId = user.companyId;
        }

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { roomNumber: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
            ];
        }

        return this.prisma.guest.findMany({
            where,
            orderBy: { createdAt: 'desc' }
        });
    }

    async create(data: any, user: any): Promise<Guest> {
        const guest = await this.prisma.guest.create({
            data: {
                name: data.name,
                roomNumber: data.roomNumber,
                phone: data.phone,
                email: data.email,
                checkInDate: new Date(data.checkInDate),
                checkOutDate: data.checkOutDate ? new Date(data.checkOutDate) : null,
                notes: data.notes,
                companyId: user.companyId
            }
        });

        // Send Welcome Message
        if (guest.phone) {
            await this.whatsappService.sendMessage(
                guest.phone,
                `Sayın ${guest.name}, otelimize hoş geldiniz! Herhangi bir isteğiniz olursa buradan bize ulaşabilirsiniz.`
            );
            await this.prisma.guest.update({
                where: { id: guest.id },
                data: { welcomeSent: true }
            });
        }

        return guest;
    }

    async sendWelcomeMessage(id: string, user: any): Promise<void> {
        const where: any = { id };
        if (user.role !== 'admin') {
            where.companyId = user.companyId;
        }

        const guest = await this.prisma.guest.findFirst({ where });
        if (!guest || !guest.phone) return;

        await this.whatsappService.sendMessage(
            guest.phone,
            `Sayın ${guest.name}, otelimize hoş geldiniz! Herhangi bir isteğiniz olursa buradan bize ulaşabilirsiniz.`
        );

        await this.prisma.guest.update({
            where: { id: guest.id },
            data: { welcomeSent: true }
        });
    }
}
