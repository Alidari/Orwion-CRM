import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { GuestRequestService } from './guest-request.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('api/crm/requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GuestRequestController {
    constructor(private readonly guestRequestService: GuestRequestService) { }

    @Post()
    create(@Body() body: any) {
        return this.guestRequestService.create(body);
    }

    @Get()
    findAll(@Query() query: any, @Request() req) {
        return this.guestRequestService.findAll(query, req.user);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.guestRequestService.findOne(id);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() body: any) {
        return this.guestRequestService.update(id, body);
    }

    @Delete(':id')
    remove(@Param('id') id: string) {
        return this.guestRequestService.remove(id);
    }
}
