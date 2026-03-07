import { Controller, Get, Post, Body, Param, Query, UseGuards, Request, Patch, Delete } from '@nestjs/common';
import { GuestsService } from './guests.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('crm/guests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GuestsController {
    constructor(private readonly guestsService: GuestsService) { }

    @Get()
    findAll(@Request() req, @Query('search') search?: string) {
        return this.guestsService.findAll(req.user, search);
    }

    @Post()
    create(@Body() body: any, @Request() req) {
        return this.guestsService.create(body, req.user);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @Request() req) {
        return this.guestsService.findOne(id, req.user);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() body: any, @Request() req) {
        return this.guestsService.update(id, body, req.user);
    }

    @Delete(':id')
    remove(@Param('id') id: string, @Request() req) {
        return this.guestsService.remove(id, req.user);
    }

    @Post(':id/welcome')
    sendWelcomeMessage(@Param('id') id: string, @Request() req) {
        return this.guestsService.sendWelcomeMessage(id, req.user);
    }
}
