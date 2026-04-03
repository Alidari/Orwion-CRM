import { Controller, Post, Body, Get, UseGuards, Request, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { Throttle, SkipThrottle } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
    constructor(private authService: AuthService) { }

    // ─── Brute-Force Koruması: 60sn'de max 5 login (test ortamında TestAwareThrottlerGuard devre dışı bırakır) ───
    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @Post('login')
    async login(@Body() loginDto: LoginDto) {
        const user = await this.authService.validateUser(loginDto.email, loginDto.password);
        if (!user) {
            throw new UnauthorizedException('Geçersiz e-posta veya şifre');
        }
        return this.authService.login(user);
    }

    // ─── Spam Koruması: 60sn'de max 10 kayıt ───
    @Throttle({ default: { limit: 10, ttl: 60000 } })
    @Post('register')
    async register(@Body() registerDto: RegisterDto) {
        return this.authService.register(registerDto);
    }

    // ─── /me endpoint rate limit'ten muaf (JWT korumalı, zaten güvende) ───
    @SkipThrottle()
    @UseGuards(JwtAuthGuard)
    @Get('me')
    async getProfile(@Request() req) {
        const user = await this.authService.getMe(req.user.sub || req.user.id);
        return user;
    }
}
