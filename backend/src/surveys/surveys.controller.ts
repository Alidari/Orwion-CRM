import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request, Query } from '@nestjs/common';
import { SurveysService } from './surveys.service';
import { CreateSurveyDto } from './dto/create-survey.dto';
import { SubmitResponseDto } from './dto/submit-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Modules } from '../auth/decorators/modules.decorator';
import { ModulesGuard } from '../auth/guards/modules.guard';

@Controller('surveys')
@Modules('guestrelation')
export class SurveysController {
    constructor(private readonly surveysService: SurveysService) { }

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
    @Roles('admin', 'super_admin')
    create(@Body() createSurveyDto: CreateSurveyDto, @Request() req) {
        return this.surveysService.create(createSurveyDto, req.user);
    }

    @Get()
    @UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
    @Roles('admin', 'super_admin', 'manager')
    findAll(@Request() req) {
        return this.surveysService.findAll(req.user);
    }

    @Get('active/:companyId')
    findAllActive(@Param('companyId') companyId: string) {
        return this.surveysService.findAllActive(companyId);
    }

    @Post('submit')
    submitResponse(@Body() submitResponseDto: SubmitResponseDto) {
        return this.surveysService.submitResponse(submitResponseDto);
    }

    @Get(':id')
    @UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
    @Roles('admin', 'super_admin', 'manager', 'guest')
    findOne(@Param('id') id: string, @Request() req) {
        return this.surveysService.findOne(id, req.user);
    }

    @Get(':id/stats')
    @UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
    @Roles('admin', 'super_admin', 'manager')
    getStats(@Param('id') id: string, @Request() req) {
        return this.surveysService.getStats(id, req.user);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
    @Roles('admin', 'super_admin')
    update(@Param('id') id: string, @Body() updateSurveyDto: Partial<CreateSurveyDto>, @Request() req) {
        return this.surveysService.update(id, updateSurveyDto, req.user);
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
    @Roles('admin', 'super_admin')
    remove(@Param('id') id: string, @Request() req) {
        return this.surveysService.remove(id, req.user);
    }
}
