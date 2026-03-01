import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { ProposalService } from './proposal.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('proposals')
@UseGuards(JwtAuthGuard, RolesGuard)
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

    @Patch(':id')
    update(@Param('id') id: string, @Body() body: any, @Request() req) {
        return this.proposalService.update(id, body, req.user);
    }

    @Delete(':id')
    remove(@Param('id') id: string, @Request() req) {
        return this.proposalService.remove(id, req.user);
    }
}
