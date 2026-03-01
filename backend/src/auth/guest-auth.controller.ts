import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { GuestAuthService } from './guest-auth.service';
import { GuestLoginDto } from './dto/guest-login.dto';

@ApiTags('Guest Authentication')
@Controller('auth/guest')
export class GuestAuthController {
    constructor(private readonly guestAuthService: GuestAuthService) { }

    @Post('login')
    @ApiOperation({ summary: 'Misafir girişi (Oda No + Soyisim)' })
    @ApiResponse({ status: 200, description: 'Giriş başarılı' })
    @ApiResponse({ status: 401, description: 'Hatalı bilgiler' })
    async login(@Body() loginDto: GuestLoginDto) {
        return this.guestAuthService.login(loginDto);
    }
}
