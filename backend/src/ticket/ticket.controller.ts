import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { TicketService } from './ticket.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('api/tickets')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TicketController {
    constructor(private readonly ticketService: TicketService) { }

    @Post()
    create(@Body() body: any, @Query('user') user: any) {
        // In a real app, user ID comes from Request
        return this.ticketService.create(body);
    }

    @Get()
    findAll(@Query() query: any) {
        return this.ticketService.findAll(query);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.ticketService.findOne(id);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() body: any) {
        return this.ticketService.update(id, body);
    }

    @Delete(':id')
    @Roles('admin')
    remove(@Param('id') id: string) {
        return this.ticketService.remove(id);
    }
}
