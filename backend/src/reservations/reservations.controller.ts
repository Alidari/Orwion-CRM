import { Controller, Get, Post, Body, Put, Patch, Param, Delete, Query, UseGuards, Request } from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import { CreateReservationDto, UpdateReservationDto } from './dto/reservation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Modules } from '../auth/decorators/modules.decorator';
import { ModulesGuard } from '../auth/guards/modules.guard';

@Controller('guest/reservations')
@UseGuards(JwtAuthGuard, ModulesGuard)
@Modules('guestrelation')
export class ReservationsController {
    constructor(private readonly reservationsService: ReservationsService) { }

    @Get()
    findAll(@Request() req, @Query('date') date?: string) {
        return this.reservationsService.findAll(req.user, date);
    }

    @Post()
    create(@Body() createReservationDto: CreateReservationDto, @Request() req) {
        return this.reservationsService.create(createReservationDto, req.user);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @Request() req) {
        return this.reservationsService.findOne(id, req.user);
    }

    @Put(':id')
    update(@Param('id') id: string, @Body() updateReservationDto: UpdateReservationDto, @Request() req) {
        return this.reservationsService.update(id, updateReservationDto, req.user);
    }

    @Patch(':id')
    patch(@Param('id') id: string, @Body() updateReservationDto: UpdateReservationDto, @Request() req) {
        return this.reservationsService.update(id, updateReservationDto, req.user);
    }

    @Delete(':id')
    remove(@Param('id') id: string, @Request() req) {
        return this.reservationsService.remove(id, req.user);
    }
}
