import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GuestAuthService } from '../guest-auth.service';

@Injectable()
export class GuestJwtStrategy extends PassportStrategy(Strategy, 'guest-jwt') {
    constructor(
        private configService: ConfigService,
        private guestAuthService: GuestAuthService,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: configService.get<string>('JWT_SECRET') || 'secret',
        });
    }

    async validate(payload: any) {
        if (payload.role !== 'guest') {
            return null; // Don't throw, just fail this strategy so proper JWT strategy can run
        }
        const guest = await this.guestAuthService.validateGuest(payload.sub);
        if (!guest) {
            throw new UnauthorizedException();
        }
        // Return a user-like object so decorators work
        return {
            id: guest.id,
            name: guest.name,
            roomNumber: guest.roomNumber,
            // @ts-ignore
            companyId: guest.companyId,
            role: 'guest',
        };
    }
}
