import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { TicketService } from './ticket.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Modules } from '../auth/decorators/modules.decorator';
import { ModulesGuard } from '../auth/guards/modules.guard';

@Controller('tickets')
@UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
@Modules('it-consulting')
export class TicketController {
    constructor(private readonly ticketService: TicketService) { }

    @Post()
    create(@Body() body: any, @Request() req) {
        return this.ticketService.create(body, req.user);
    }

    @Get()
    findAll(@Query() query: any, @Request() req) {
        return this.ticketService.findAll(query, req.user);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @Request() req) {
        return this.ticketService.findOne(id, req.user);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() body: any, @Request() req) {
        return this.ticketService.update(id, body, req.user);
    }

    @Delete(':id')
    @Roles('admin')
    remove(@Param('id') id: string, @Request() req) {
        return this.ticketService.remove(id, req.user);
    }
}
