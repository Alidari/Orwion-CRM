import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { ProposalService } from './proposal.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('api/proposals')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProposalController {
    constructor(private readonly proposalService: ProposalService) { }

    @Post()
    create(@Body() body: any) {
        return this.proposalService.create(body);
    }

    @Get()
    findAll(@Query() query: any, @Request() req) {
        return this.proposalService.findAll(query, req.user);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.proposalService.findOne(id);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() body: any) {
        return this.proposalService.update(id, body);
    }

    @Delete(':id')
    remove(@Param('id') id: string) {
        return this.proposalService.remove(id);
    }
}
