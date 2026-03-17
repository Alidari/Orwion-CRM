import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { GuestAuthService } from './guest-auth.service';
import { GuestLoginDto } from './dto/guest-login.dto';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Guest Authentication')
@Controller('auth/guest')
export class GuestAuthController {
    constructor(private readonly guestAuthService: GuestAuthService) { }

    // ─── Brute-Force Koruması: 60sn'de max 5 misafir giriş denemesi ───
    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @Post('login')
    @ApiOperation({ summary: 'Misafir girişi (Oda No + Soyisim)' })
    @ApiResponse({ status: 200, description: 'Giriş başarılı' })
    @ApiResponse({ status: 401, description: 'Hatalı bilgiler' })
    @ApiResponse({ status: 429, description: 'Çok fazla deneme — lütfen bekleyin' })
    async login(@Body() loginDto: GuestLoginDto) {
        return this.guestAuthService.login(loginDto);
    }
}
