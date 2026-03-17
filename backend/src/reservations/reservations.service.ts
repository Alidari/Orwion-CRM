import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WhatsappTemplateService } from '../integrations/whatsapp/whatsapp-template.service';
import { CreateReservationDto, UpdateReservationDto } from './dto/reservation.dto';
import { TenantHelper } from '../common/utils/tenant-helper';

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
        private whatsappTemplateService: WhatsappTemplateService,
    ) { }

    async findAll(user: any, date?: string) {
        const where: any = {};
        TenantHelper.applyCompanyFilter(where, user);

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
                companyId: user.effectiveCompanyId || user.companyId
            },
        });

        // Send WhatsApp confirmation if phone provided
        if (dto.phone) {
            const restaurantKey = dto.restaurant as keyof typeof this.RESTAURANT_NAMES || 'pruva';
            const restaurantName = this.RESTAURANT_NAMES[restaurantKey] || dto.restaurant || '';

            try {
                await this.whatsappTemplateService.processRuleAndSend(
                    reservation.companyId,
                    'RESERVATION_CREATED',
                    dto.phone,
                    {
                        1: dto.guestName || '',
                        guestName: dto.guestName || '',
                        restaurantName: restaurantName,
                        date: dto.date || '',
                        time: dto.time || '',
                        guestsCount: (dto.guestsCount || 0).toString(),
                        roomNumber: dto.roomNumber || '',
                        hotelName: this.HOTEL_NAME,
                    },
                    reservation.id
                );
            } catch (error) {
                console.error('Failed to send reservation WhatsApp:', error);
            }
        }

        return reservation;
    }

    async update(id: string, dto: UpdateReservationDto, user: any) {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const check = await this.prisma.reservation.findFirst({ where });
        if (!check) throw new NotFoundException('Reservation not found');

        return await this.prisma.reservation.update({
            where: { id: check.id },
            data: dto,
        });
    }

    async remove(id: string, user: any) {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const check = await this.prisma.reservation.findFirst({ where });
        if (!check) throw new NotFoundException('Reservation not found');

        await this.prisma.reservation.delete({
            where: { id: check.id },
        });
        return { message: 'Deleted' };
    }
}
