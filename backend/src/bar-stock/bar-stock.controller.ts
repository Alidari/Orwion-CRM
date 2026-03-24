import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Res, StreamableFile } from '@nestjs/common';
import { BarStockService } from './bar-stock.service';
import { CreateBarDto } from './dto/create-bar.dto';
import { CreateBarStockDto } from './dto/create-bar-stock.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { User } from '@prisma/client';
import { Modules } from '../auth/decorators/modules.decorator';
import { ModulesGuard } from '../auth/guards/modules.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('bar-stock')
@UseGuards(JwtAuthGuard, ModulesGuard)
@Modules('bar-stock')
export class BarStockController {
    constructor(private readonly barStockService: BarStockService) { }

    @Post('bars')
    @UseGuards(JwtAuthGuard)
    createBar(@Body() dto: CreateBarDto, @CurrentUser() user: User) {
        return this.barStockService.createBar(dto, user);
    }

    @Get('bars')
    @UseGuards(JwtAuthGuard)
    findAllBars(@CurrentUser() user: User, @Query('includeInactive') includeInactive?: string) {
        return this.barStockService.findAllBars(user, includeInactive === 'true');
    }

    @Patch('bars/reorder')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'super_admin')
    reorderBars(@Body() body: { ids: string[] }, @CurrentUser() user: User) {
        return this.barStockService.reorderBars(body.ids, user);
    }

    @Patch('bars/:id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'super_admin')
    updateBar(@Param('id') id: string, @Body() dto: any, @CurrentUser() user: User) {
        return this.barStockService.updateBar(id, dto, user);
    }

    @Delete('bars/:id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'super_admin')
    deleteBar(@Param('id') id: string, @CurrentUser() user: User) {
        return this.barStockService.deleteBar(id, user);
    }

    @Get(':barId')
    @UseGuards(JwtAuthGuard)
    findStock(
        @Param('barId') barId: string,
        @CurrentUser() user: User,
        @Query('date') date?: string,
    ) {
        console.log(`[CONTROLLER] findStock called for barId=${barId}, date=${date}`);
        return this.barStockService.findStock(barId, user, date);
    }

    @Post(':barId')
    @UseGuards(JwtAuthGuard)
    saveStock(
        @Param('barId') barId: string,
        @Body() dto: CreateBarStockDto,
        @CurrentUser() user: User,
    ) {
        return this.barStockService.saveStock(barId, dto, user);
    }


    @Get(':barId/export')
    @UseGuards(JwtAuthGuard)
    async exportStock(
        @Param('barId') barId: string,
        @Query('date') date: string,
        @Query('format') format: string = 'xlsx',
        @CurrentUser() user: User,
        @Res() res: any,
    ) {
        try {
            const buffer = await this.barStockService.exportStock(barId, date, format, user);
            const filename = `stock_${barId}_${date}.${format}`;

            res.setHeader('Content-Type', format === 'xlsx' ?
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' :
                'application/pdf'
            );
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

            return res.send(buffer);
        } catch (error: any) {
            console.error('[CONTROLLER] Export error:', error);
            return res.status(500).send(error.message);
        }
    }


}
