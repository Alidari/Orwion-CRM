import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { GuestLoginDto } from './dto/guest-login.dto';

@Injectable()
export class GuestAuthService {
    constructor(
        private prisma: PrismaService,
        private jwtService: JwtService,
    ) { }

    async login(loginDto: GuestLoginDto) {
        const { roomNumber, lastName } = loginDto;

        // Find active reservations matching the room number, then check last name
        const reservations = await this.prisma.guestReservation.findMany({
            where: {
                roomNumber: roomNumber,
                status: 'active',
            },
            include: {
                guest: true,
            },
        });

        const match = reservations.find(r => {
            const parts = r.guest.name.split(' ');
            const gLastName = parts[parts.length - 1].toLowerCase();
            return gLastName === lastName.toLowerCase();
        });

        if (!match) {
            throw new UnauthorizedException('Geçersiz oda numarası veya soyisim.');
        }

        const guest = match.guest;

        const payload = {
            sub: guest.id,
            roomNumber: match.roomNumber,
            name: guest.name,
            companyId: guest.companyId,
            role: 'guest',
        };

        return {
            access_token: this.jwtService.sign(payload),
            guest: {
                id: guest.id,
                name: guest.name,
                roomNumber: match.roomNumber,
                companyId: guest.companyId,
            },
        };
    }

    async validateGuest(id: string) {
        return this.prisma.guest.findUnique({
            where: { id },
        });
    }
}
