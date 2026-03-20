import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Guest Info')
@Controller('auth/guest')
export class GuestInfoController {
    constructor(private readonly configService: ConfigService) {}

    @Get('info')
    @ApiOperation({ summary: 'Misafir portalı için otel bilgilerini döner (WhatsApp numarası vb.)' })
    getGuestInfo() {
        const whatsappNumber = this.configService.get<string>('TWILIO_WHATSAPP_NUMBER') || '';
        // Strip "whatsapp:" prefix if present
        const cleanNumber = whatsappNumber.replace('whatsapp:', '');

        return {
            whatsappNumber: cleanNumber,
        };
    }
}
