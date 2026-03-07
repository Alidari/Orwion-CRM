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

        // Find a guest with matching room number
        // We check if any guest in that room has the last name
        const guests = await this.prisma.guest.findMany({
            where: {
                roomNumber: roomNumber,
            },
        });

        const guest = guests.find(g => {
            const parts = g.name.split(' ');
            const gLastName = parts[parts.length - 1].toLowerCase();
            return gLastName === lastName.toLowerCase();
        });

        if (!guest) {
            throw new UnauthorizedException('Geçersiz oda numarası veya soyisim.');
        }

        const payload = {
            sub: guest.id,
            roomNumber: guest.roomNumber,
            name: guest.name,
            companyId: guest.companyId,
            role: 'guest',
        };

        return {
            access_token: this.jwtService.sign(payload),
            guest: {
                id: guest.id,
                name: guest.name,
                roomNumber: guest.roomNumber,
                // @ts-ignore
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
