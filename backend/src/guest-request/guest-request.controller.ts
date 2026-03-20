import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request, NotFoundException } from '@nestjs/common';
import { GuestRequestService } from './guest-request.service';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthGuard } from '@nestjs/passport';

@Controller('crm/requests')
export class GuestRequestController {
    constructor(private readonly guestRequestService: GuestRequestService) { }

    // ── PUBLIC endpoint (no auth) ──────────────────────────────────
    @Get('track/:token')
    async findByTrackingToken(@Param('token') token: string) {
        const result = await this.guestRequestService.findByTrackingToken(token);
        if (!result) throw new NotFoundException('Talep bulunamadı');
        return result;
    }

    // ── AUTH-protected endpoints ────────────────────────────────────
    @Post()
    @UseGuards(AuthGuard(['guest-jwt', 'jwt']), RolesGuard)
    create(@Body() body: any, @Request() req) {
        return this.guestRequestService.create(body, req.user);
    }

    @Get()
    @UseGuards(AuthGuard(['guest-jwt', 'jwt']), RolesGuard)
    findAll(@Query() query: any, @Request() req) {
        return this.guestRequestService.findAll(query, req.user);
    }

    @Get(':id')
    @UseGuards(AuthGuard(['guest-jwt', 'jwt']), RolesGuard)
    findOne(@Param('id') id: string, @Request() req) {
        return this.guestRequestService.findOne(id, req.user);
    }

    @Patch(':id')
    @UseGuards(AuthGuard(['guest-jwt', 'jwt']), RolesGuard)
    update(@Param('id') id: string, @Body() body: any, @Request() req) {
        return this.guestRequestService.update(id, body, req.user);
    }

    @Delete(':id')
    @UseGuards(AuthGuard(['guest-jwt', 'jwt']), RolesGuard)
    remove(@Param('id') id: string, @Request() req) {
        return this.guestRequestService.remove(id, req.user);
    }
}
