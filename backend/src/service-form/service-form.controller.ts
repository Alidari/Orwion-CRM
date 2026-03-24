import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { ServiceFormService } from './service-form.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Modules } from '../auth/decorators/modules.decorator';
import { ModulesGuard } from '../auth/guards/modules.guard';

@Controller('service-forms')
@UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
@Modules('it-consulting')
export class ServiceFormController {
    constructor(private readonly serviceFormService: ServiceFormService) { }

    @Post()
    create(@Body() body: any, @Request() req) {
        return this.serviceFormService.create(body, req.user);
    }

    @Get()
    findAll(@Query() query: any, @Request() req) {
        return this.serviceFormService.findAll(query, req.user);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @Request() req) {
        return this.serviceFormService.findOne(id, req.user);
    }
}
