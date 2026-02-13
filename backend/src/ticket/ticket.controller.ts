import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { TicketService } from './ticket.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('api/tickets')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TicketController {
    constructor(private readonly ticketService: TicketService) { }

    @Post()
    create(@Body() body: any, @Request() req) {
        return this.ticketService.create({
            ...body,
            createdById: req.user.id,
        });
    }

    @Get()
    findAll(@Query() query: any, @Request() req) {
        return this.ticketService.findAll(query, req.user);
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
