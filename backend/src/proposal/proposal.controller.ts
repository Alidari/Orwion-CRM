import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request, Res } from '@nestjs/common';
import { ProposalService } from './proposal.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import * as Express from 'express';
import { Modules } from '../auth/decorators/modules.decorator';
import { ModulesGuard } from '../auth/guards/modules.guard';

@Controller('proposals')
@UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
@Modules('it-consulting')
export class ProposalController {
    constructor(private readonly proposalService: ProposalService) { }

    @Post()
    create(@Body() body: any, @Request() req) {
        return this.proposalService.create(body, req.user);
    }

    @Get()
    findAll(@Query() query: any, @Request() req) {
        return this.proposalService.findAll(query, req.user);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @Request() req) {
        return this.proposalService.findOne(id, req.user);
    }

    @Get(':id/pdf')
    async downloadPdf(@Param('id') id: string, @Request() req, @Res() res: Express.Response) {
        const buffer = await this.proposalService.exportPdf(id, req.user);
        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename=teklif-${id}.pdf`,
            'Content-Length': buffer.length,
        });
        res.end(buffer);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() body: any, @Request() req) {
        return this.proposalService.update(id, body, req.user);
    }

    @Delete(':id')
    remove(@Param('id') id: string, @Request() req) {
        return this.proposalService.remove(id, req.user);
    }
}
