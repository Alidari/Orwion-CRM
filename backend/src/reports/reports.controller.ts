import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ApiOperation, ApiTags, ApiQuery } from '@nestjs/swagger';
import { Modules } from '../auth/decorators/modules.decorator';
import { ModulesGuard } from '../auth/guards/modules.guard';

@ApiTags('Reports')
@Controller('reports')
@UseGuards(JwtAuthGuard, ModulesGuard)
@Modules('dashboard')
export class ReportsController {
    constructor(private readonly reportsService: ReportsService) { }

    @Get('tickets-summary')
    @ApiOperation({ summary: 'Talep durum dağılımı (Pie chart)' })
    async getTicketStats(@CurrentUser() user: any) {
        return this.reportsService.getTicketStats(user);
    }

    @Get('guest-requests-summary')
    @ApiOperation({ summary: 'Departman bazlı misafir talebi özeti' })
    async getGuestRequestStats(@CurrentUser() user: any) {
        return this.reportsService.getGuestRequestStats(user);
    }

    @Get('monthly-activity')
    @ApiOperation({ summary: 'Son 6 aylık aktivite trendi' })
    async getMonthlyActivity(@CurrentUser() user: any) {
        return this.reportsService.getMonthlyActivity(user);
    }

    @Get('department-performance')
    @ApiOperation({ summary: 'Departman bazlı performans (talep sayısı + ort. çözüm süresi)' })
    async getDepartmentPerformance(@CurrentUser() user: any) {
        return this.reportsService.getDepartmentPerformance(user);
    }

    @Get('resolution-time')
    @ApiOperation({ summary: 'Çözüm süresi dağılımı (< 2h, 2-8h, 8-24h, >24h)' })
    async getResolutionTimeStats(@CurrentUser() user: any) {
        return this.reportsService.getResolutionTimeStats(user);
    }

    @Get('export')
    @ApiOperation({ summary: 'Ham veri dışa aktarma (Excel/CSV için)' })
    @ApiQuery({ name: 'type', enum: ['tickets', 'requests'], required: true })
    async getExportData(
        @CurrentUser() user: any,
        @Query('type') type: 'tickets' | 'requests',
    ) {
        return this.reportsService.getExportData(user, type ?? 'tickets');
    }
}
