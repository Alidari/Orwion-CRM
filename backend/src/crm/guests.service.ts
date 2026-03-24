import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Guest } from '@prisma/client';
import { WorkflowService } from '../integrations/whatsapp/workflow.service';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class GuestsService {
    constructor(
        private prisma: PrismaService,
        private workflowService: WorkflowService,
    ) { }

    async findAll(user: any, options: {
        search?: string;
        page: number;
        limit: number;
        sortBy: string;
        sortDir: 'asc' | 'desc';
        tab: string;
    }): Promise<any> {
        const { search, page, limit, sortBy, sortDir, tab } = options;
        const where: any = {};

        TenantHelper.applyCompanyFilter(where, user);

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { reservations: { some: { roomNumber: { contains: search, mode: 'insensitive' } } } },
            ];
        }

        // Tab-based filtering using reservation status/dates
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

        if (tab === 'active') {
            where.reservations = {
                some: {
                    OR: [
                        { checkOutDate: null },
                        { checkOutDate: { gt: todayEnd } },
                    ],
                },
            };
        } else if (tab === 'today') {
            where.reservations = {
                some: {
                    checkOutDate: { gte: todayStart, lt: todayEnd },
                },
            };
        } else if (tab === 'past') {
            where.reservations = {
                some: {
                    checkOutDate: { lt: todayStart },
                },
            };
            // Exclude guests who also have active reservations
            where.NOT = {
                reservations: {
                    some: {
                        OR: [
                            { checkOutDate: null },
                            { checkOutDate: { gte: todayStart } },
                        ],
                    },
                },
            };
        }

        // Build orderBy
        let orderBy: any = { createdAt: sortDir };
        if (sortBy === 'name') {
            orderBy = { name: sortDir };
        } else if (sortBy === 'createdAt') {
            orderBy = { createdAt: sortDir };
        }
        // For reservation-derived fields, we sort after fetch

        const skip = (page - 1) * limit;

        // Build base where for tab counts (same company + search, but no tab filter)
        const baseWhere: any = {};
        TenantHelper.applyCompanyFilter(baseWhere, user);
        if (search) {
            baseWhere.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { reservations: { some: { roomNumber: { contains: search, mode: 'insensitive' } } } },
            ];
        }

        const [total, guests, countAll, countActive, countToday, countPast] = await Promise.all([
            this.prisma.guest.count({ where }),
            this.prisma.guest.findMany({
                where,
                include: {
                    company: { select: { name: true } },
                    reservations: {
                        orderBy: { checkInDate: 'desc' },
                    },
                },
                orderBy,
                skip,
                take: limit,
            }),
            // Tab counts
            this.prisma.guest.count({ where: baseWhere }),
            this.prisma.guest.count({
                where: {
                    ...baseWhere,
                    reservations: {
                        some: {
                            OR: [
                                { checkOutDate: null },
                                { checkOutDate: { gt: todayEnd } },
                            ],
                        },
                    },
                },
            }),
            this.prisma.guest.count({
                where: {
                    ...baseWhere,
                    reservations: {
                        some: {
                            checkOutDate: { gte: todayStart, lt: todayEnd },
                        },
                    },
                },
            }),
            this.prisma.guest.count({
                where: {
                    ...baseWhere,
                    reservations: {
                        some: {
                            checkOutDate: { lt: todayStart },
                        },
                    },
                    NOT: {
                        reservations: {
                            some: {
                                OR: [
                                    { checkOutDate: null },
                                    { checkOutDate: { gte: todayStart } },
                                ],
                            },
                        },
                    },
                },
            }),
        ]);

        // Get the active reservation (or most recent) for each guest
        const data = guests.map(guest => {
            const activeReservation = guest.reservations.find(r => r.status === 'active')
                || guest.reservations[0]
                || null;

            return {
                ...guest,
                roomNumber: activeReservation?.roomNumber || '-',
                checkInDate: activeReservation?.checkInDate || guest.createdAt,
                checkOutDate: activeReservation?.checkOutDate || null,
                notes: activeReservation?.notes || null,
                welcomeSent: activeReservation?.welcomeSent || false,
                activeReservation,
                reservationCount: guest.reservations.length,
                stats: { pending: 0, completed: 0 },
            };
        });

        // Sort by reservation-derived fields if needed
        if (sortBy === 'roomNumber' || sortBy === 'checkInDate' || sortBy === 'checkOutDate') {
            data.sort((a, b) => {
                let valA: any, valB: any;
                if (sortBy === 'roomNumber') {
                    valA = a.roomNumber || '';
                    valB = b.roomNumber || '';
                    return sortDir === 'asc' ? valA.localeCompare(valB, undefined, { numeric: true }) : valB.localeCompare(valA, undefined, { numeric: true });
                } else {
                    valA = a[sortBy] ? new Date(a[sortBy]).getTime() : 0;
                    valB = b[sortBy] ? new Date(b[sortBy]).getTime() : 0;
                    return sortDir === 'asc' ? valA - valB : valB - valA;
                }
            });
        }

        return {
            data,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
                tabCounts: {
                    all: countAll,
                    active: countActive,
                    today: countToday,
                    past: countPast,
                },
            },
        };
    }

    /**
     * Create a guest + reservation.
     * If a guest with the same phone already exists in this company, 
     * we reuse the existing guest and add a new reservation.
     */
    async create(data: any, user: any): Promise<any> {
        const companyId = user.effectiveCompanyId || user.companyId;
        let guest: Guest | null = null;
        let isExisting = false;

        // Check for existing guest by phone (if phone provided)
        if (data.phone) {
            const existing = await this.prisma.guest.findFirst({
                where: { phone: data.phone, companyId },
            });

            if (existing) {
                // Update name/email if they've changed
                guest = await this.prisma.guest.update({
                    where: { id: existing.id },
                    data: {
                        name: data.name || existing.name,
                        email: data.email || existing.email,
                        language: data.language || existing.language,
                    },
                });
                isExisting = true;
            }
        }

        if (!guest) {
            guest = await this.prisma.guest.create({
                data: {
                    name: data.name,
                    phone: data.phone,
                    email: data.email,
                    language: data.language || 'tr',
                    companyId,
                },
            });
        }

        // Create the reservation
        const reservation = await this.prisma.guestReservation.create({
            data: {
                guestId: guest.id,
                roomNumber: data.roomNumber,
                checkInDate: new Date(data.checkInDate),
                checkOutDate: data.checkOutDate ? new Date(data.checkOutDate) : null,
                notes: data.notes,
                status: 'active',
                companyId,
            },
        });

        // Trigger GUEST_CREATED workflow
        try {
            await this.workflowService.executeForEvent(
                guest.companyId,
                'GUEST_CREATED',
                {
                    name: guest.name,
                    guestName: guest.name,
                    fullGuestName: guest.name,
                    roomNumber: reservation.roomNumber,
                    phone: guest.phone || '',
                    guestPhone: guest.phone || '',
                    hotelName: 'Orwion Hotel',
                    date: new Date().toLocaleDateString('tr-TR'),
                    time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
                },
                guest.phone || undefined,
                guest.id,
            );
        } catch (error) {
            console.error('Workflow execution failed for GUEST_CREATED:', error);
        }

        return {
            ...guest,
            roomNumber: reservation.roomNumber,
            checkInDate: reservation.checkInDate,
            checkOutDate: reservation.checkOutDate,
            notes: reservation.notes,
            welcomeSent: reservation.welcomeSent,
            activeReservation: reservation,
            isExistingGuest: isExisting,
        };
    }

    async findOne(id: string, user: any): Promise<any> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const guest = await this.prisma.guest.findFirst({
            where,
            include: {
                reservations: { orderBy: { checkInDate: 'desc' } },
            },
        });
        if (!guest) return null;

        const activeReservation = guest.reservations.find(r => r.status === 'active')
            || guest.reservations[0]
            || null;

        // Fetch all requests for this guest's room numbers
        const roomNumbers = guest.reservations.map(r => r.roomNumber).filter(r => r !== '-');
        const requestWhere = TenantHelper.applyCompanyFilter(
            roomNumbers.length > 0 ? { roomNumber: { in: roomNumbers } } : { roomNumber: '-impossible-' },
            user,
        );

        const requests = await this.prisma.guestRequest.findMany({
            where: requestWhere,
            orderBy: { createdAt: 'desc' },
        });

        return {
            ...guest,
            roomNumber: activeReservation?.roomNumber || '-',
            checkInDate: activeReservation?.checkInDate || guest.createdAt,
            checkOutDate: activeReservation?.checkOutDate || null,
            notes: activeReservation?.notes || null,
            welcomeSent: activeReservation?.welcomeSent || false,
            activeReservation,
            requests,
        };
    }

    async update(id: string, data: any, user: any): Promise<any> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        // Update guest personal info
        const guest = await this.prisma.guest.update({
            where: { id },
            data: {
                name: data.name,
                phone: data.phone,
                email: data.email,
                language: data.language,
            },
        });

        // Update active reservation if reservation fields provided
        if (data.roomNumber || data.checkInDate || data.checkOutDate !== undefined || data.notes !== undefined) {
            const activeRes = await this.prisma.guestReservation.findFirst({
                where: { guestId: id, status: 'active' },
                orderBy: { checkInDate: 'desc' },
            });

            if (activeRes) {
                await this.prisma.guestReservation.update({
                    where: { id: activeRes.id },
                    data: {
                        roomNumber: data.roomNumber || activeRes.roomNumber,
                        checkInDate: data.checkInDate ? new Date(data.checkInDate) : activeRes.checkInDate,
                        checkOutDate: data.checkOutDate ? new Date(data.checkOutDate) : data.checkOutDate === '' ? null : activeRes.checkOutDate,
                        notes: data.notes !== undefined ? data.notes : activeRes.notes,
                    },
                });
            }
        }

        return this.findOne(id, user);
    }

    async remove(id: string, user: any): Promise<void> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        // Delete reservations first (cascade should handle it but be explicit)
        await this.prisma.guestReservation.deleteMany({ where: { guestId: id } });
        await this.prisma.guest.delete({ where: { id } });
    }

    async sendWelcomeMessage(id: string, user: any): Promise<void> {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const guest = await this.prisma.guest.findFirst({
            where,
            include: {
                reservations: { where: { status: 'active' }, orderBy: { checkInDate: 'desc' }, take: 1 },
            },
        });
        if (!guest || !guest.phone) return;

        const activeRes = guest.reservations[0];

        await this.workflowService.executeForEvent(
            guest.companyId,
            'GUEST_CREATED',
            {
                name: guest.name,
                guestName: guest.name,
                fullGuestName: guest.name,
                roomNumber: activeRes?.roomNumber || '-',
                phone: guest.phone,
                guestPhone: guest.phone,
                hotelName: 'Orwion Hotel',
                date: new Date().toLocaleDateString('tr-TR'),
                time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
            },
            guest.phone,
            guest.id,
        );
    }
}
