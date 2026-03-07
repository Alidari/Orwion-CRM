import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Guest } from '@prisma/client';
import { WhatsappTemplateService } from '../integrations/whatsapp/whatsapp-template.service';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class GuestsService {
    constructor(
        private prisma: PrismaService,
        private whatsappTemplateService: WhatsappTemplateService,
    ) { }

    async findAll(user: any, search?: string): Promise<any[]> {
        const where: any = {};

        TenantHelper.applyCompanyFilter(where, user);

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { roomNumber: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
            ];
        }

        const guests = await this.prisma.guest.findMany({
            where,
            include: { company: { select: { name: true } } },
            orderBy: { createdAt: 'desc' }
        });

        // Fetch request counts for these guests
        const roomNumbers = guests.map(g => g.roomNumber);
        const requestWhere = TenantHelper.applyCompanyFilter({
            roomNumber: { in: roomNumbers }
        }, user);

        const requests = await this.prisma.guestRequest.findMany({
            where: requestWhere,
            select: {
                roomNumber: true,
                status: true
            }
        });

        return guests.map(guest => {
            const guestRequests = requests.filter(r => r.roomNumber === guest.roomNumber);
            return {
                ...guest,
                stats: {
                    pending: guestRequests.filter(r => r.status === 'pending' || r.status === 'in_progress').length,
                    completed: guestRequests.filter(r => r.status === 'resolved' || r.status === 'completed').length
                }
            };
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
                companyId: user.effectiveCompanyId || user.companyId
            }
        });

        // Send Welcome Message
        if (guest.phone) {
            await this.whatsappTemplateService.processRuleAndSend(
                guest.companyId,
                'GUEST_CREATED',
                guest.phone,
                {
                    1: guest.name,
                    name: guest.name,
                    guestName: guest.name,
                    roomNumber: guest.roomNumber,
                    hotelName: 'Orwion Hotel'
                },
                guest.id
            );
        }

        return guest;
    }

    async findOne(id: string, user: any): Promise<any> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const guest = await this.prisma.guest.findFirst({ where });
        if (!guest) return null;

        // Fetch all requests for this room
        const requestWhere = TenantHelper.applyCompanyFilter({
            roomNumber: guest.roomNumber
        }, user);

        const requests = await this.prisma.guestRequest.findMany({
            where: requestWhere,
            orderBy: { createdAt: 'desc' }
        });

        return {
            ...guest,
            requests
        };
    }

    async update(id: string, data: any, user: any): Promise<Guest> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        return this.prisma.guest.update({
            where: { id },
            data: {
                name: data.name,
                roomNumber: data.roomNumber,
                phone: data.phone,
                email: data.email,
                checkInDate: data.checkInDate ? new Date(data.checkInDate) : undefined,
                checkOutDate: data.checkOutDate ? new Date(data.checkOutDate) : null,
                notes: data.notes,
            }
        });
    }

    async remove(id: string, user: any): Promise<void> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        await this.prisma.guest.delete({ where: { id } });
    }

    async sendWelcomeMessage(id: string, user: any): Promise<void> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const guest = await this.prisma.guest.findFirst({ where });
        if (!guest || !guest.phone) return;

        await this.whatsappTemplateService.processRuleAndSend(
            guest.companyId,
            'GUEST_CREATED',
            guest.phone,
            {
                1: guest.name,
                name: guest.name,
                roomNumber: guest.roomNumber
            },
            guest.id
        );
    }
}
