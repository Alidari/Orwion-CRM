import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WhatsappService } from '../integrations/whatsapp/whatsapp.service';
import { CreateReservationDto, UpdateReservationDto } from './dto/reservation.dto';

@Injectable()
export class ReservationsService {
    private readonly RESTAURANT_NAMES = {
        pruva: 'Pruva Restaurant',
        filika: 'Filika Restaurant',
        italian: 'Italian Restaurant',
    };

    private readonly HOTEL_NAME = 'Orwion Hotel';

    constructor(
        private prisma: PrismaService,
        private whatsappService: WhatsappService,
    ) { }

    async findAll(user: any, date?: string) {
        const where: any = {};

        if (user.role !== 'admin') {
            where.companyId = user.companyId;
        }

        if (date) {
            where.date = date;
        }

        return this.prisma.reservation.findMany({
            where,
            orderBy: [{ date: 'asc' }, { time: 'asc' }],
        });
    }

    async create(dto: CreateReservationDto, user: any) {
        const reservation = await this.prisma.reservation.create({
            data: {
                ...dto,
                companyId: user.companyId
            },
        });

        // Send WhatsApp confirmation if phone provided
        if (dto.phone) {
            const restaurantKey = dto.restaurant as keyof typeof this.RESTAURANT_NAMES || 'pruva';
            const restaurantName = this.RESTAURANT_NAMES[restaurantKey] || dto.restaurant;
            const message = `🍽️ ${this.HOTEL_NAME} - Rezervasyon Onayı

Sayın ${dto.guestName},

${restaurantName}'ta rezervasyonunuz onaylanmıştır!

📅 Tarih: ${dto.date}
🕐 Saat: ${dto.time}
👥 Kişi Sayısı: ${dto.guestsCount}
🏠 Oda: ${dto.roomNumber}

Sizi ağırlamaktan mutluluk duyacağız.
Afiyet olsun! 🍷

${this.HOTEL_NAME}`;

            try {
                const sent = await this.whatsappService.sendMessage(dto.phone, message);
                if (sent) {
                    await this.prisma.reservation.update({
                        where: { id: reservation.id },
                        data: { whatsappSent: true },
                    });
                }
            } catch (error) {
                console.error('Failed to send reservation WhatsApp:', error);
            }
        }

        return reservation;
    }

    async update(id: string, dto: UpdateReservationDto, user: any) {
        const where: any = { id };
        if (user.role !== 'admin') {
            where.companyId = user.companyId;
        }

        const check = await this.prisma.reservation.findFirst({ where });
        if (!check) throw new NotFoundException('Reservation not found');

        return await this.prisma.reservation.update({
            where: { id: check.id },
            data: dto,
        });
    }

    async remove(id: string, user: any) {
        const where: any = { id };
        if (user.role !== 'admin') {
            where.companyId = user.companyId;
        }

        const check = await this.prisma.reservation.findFirst({ where });
        if (!check) throw new NotFoundException('Reservation not found');

        await this.prisma.reservation.delete({
            where: { id: check.id },
        });
        return { message: 'Deleted' };
    }
}
