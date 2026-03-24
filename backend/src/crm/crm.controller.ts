import { Controller, Get, UseGuards, Query, Request } from '@nestjs/common';
import { GuestRequestService } from '../guest-request/guest-request.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Modules } from '../auth/decorators/modules.decorator';
import { ModulesGuard } from '../auth/guards/modules.guard';

@Controller('crm')
@UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
@Modules('crm')
export class CrmController {
    constructor(private readonly guestRequestService: GuestRequestService) { }

    @Get('stats')
    getStats(@Query('period') period: string, @Request() req) {
        return this.guestRequestService.getStats(period, req.user);
    }
}
