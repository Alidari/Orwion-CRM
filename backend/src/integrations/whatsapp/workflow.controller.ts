import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { WorkflowService } from './workflow.service';
import { CreateWorkflowDto, UpdateWorkflowDto, TestWorkflowDto } from './workflow.dto';

@ApiTags('WhatsApp Workflows')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('integrations/whatsapp/workflows')
export class WorkflowController {
    constructor(private workflowService: WorkflowService) {}

    @Get()
    @ApiOperation({ summary: 'Get effective workflows for a company (company-specific + inherited defaults)' })
    @ApiQuery({ name: 'companyId', required: false })
    async getWorkflows(@Req() req: any, @Query('companyId') companyId?: string) {
        const cid = companyId || req.user.companyId;
        return this.workflowService.getEffectiveWorkflows(cid);
    }

    @Get('defaults')
    @Roles('super_admin')
    @ApiOperation({ summary: 'Get all system default workflows (SuperAdmin only)' })
    async getDefaults() {
        return this.workflowService.getSystemDefaults();
    }

    @Post()
    @ApiOperation({ summary: 'Create a new workflow' })
    async create(@Body() dto: CreateWorkflowDto, @Req() req: any) {
        // If not super_admin, force companyId to own company
        if (req.user.role !== 'super_admin') {
            dto.companyId = req.user.companyId;
            dto.isDefault = false;
        }
        // If super_admin and no companyId, it's a system default
        if (req.user.role === 'super_admin' && !dto.companyId) {
            dto.isDefault = true;
        }
        return this.workflowService.create(dto);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update a workflow' })
    async update(@Param('id') id: string, @Body() dto: UpdateWorkflowDto) {
        return this.workflowService.update(id, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete a workflow' })
    async remove(@Param('id') id: string) {
        return this.workflowService.remove(id);
    }

    @Post(':id/test')
    @ApiOperation({ summary: 'Test/preview a workflow with mock data' })
    async test(@Param('id') id: string, @Body() dto: TestWorkflowDto) {
        return this.workflowService.testWorkflow(id, dto.mockData);
    }
}
