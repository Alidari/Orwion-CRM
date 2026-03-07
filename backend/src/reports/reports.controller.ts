import { Controller, Get, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
    constructor(private readonly reportsService: ReportsService) { }

    @Get('tickets-summary')
    async getTicketStats(@CurrentUser() user: any) {
        return this.reportsService.getTicketStats(user);
    }

    @Get('guest-requests-summary')
    async getGuestRequestStats(@CurrentUser() user: any) {
        return this.reportsService.getGuestRequestStats(user);
    }

    @Get('monthly-activity')
    async getMonthlyActivity(@CurrentUser() user: any) {
        return this.reportsService.getMonthlyActivity(user);
    }
}
