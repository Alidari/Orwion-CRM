import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { ServiceFormService } from './service-form.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('api/service-forms')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ServiceFormController {
    constructor(private readonly serviceFormService: ServiceFormService) { }

    @Post()
    create(@Body() body: any) {
        return this.serviceFormService.create(body);
    }

    @Get()
    findAll(@Query() query: any, @Request() req) {
        return this.serviceFormService.findAll(query, req.user);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.serviceFormService.findOne(id);
    }
}
