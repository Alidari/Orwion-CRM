import { Controller, Get, Post, Put, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { WhatsappTemplateService } from './whatsapp-template.service';
import { CreateWhatsappTemplateDto, UpdateWhatsappTemplateDto, CreateWhatsappRuleDto, UpdateWhatsappRuleDto, TranslateTemplateDto, CreateWhatsappTemplateTranslationDto, BulkTranslateTemplateDto } from './whatsapp-template.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('integrations/whatsapp/templates')
export class WhatsappTemplateController {
    constructor(private readonly templateService: WhatsappTemplateService) { }

    // --- Languages ---
    @Roles('admin', 'super_admin')
    @Get('languages')
    findAllLanguages(@CurrentUser() user: any) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.findAllLanguages(companyId);
    }

    // --- Templates ---
    @Roles('admin', 'super_admin')
    @Post()
    createTemplate(@CurrentUser() user: any, @Body() dto: CreateWhatsappTemplateDto) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.createTemplate(companyId, dto);
    }

    @Roles('admin', 'super_admin')
    @Get()
    findAllTemplates(@CurrentUser() user: any) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.findAllTemplates(companyId);
    }

    @Roles('admin', 'super_admin')
    @Patch(':id')
    updateTemplate(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateWhatsappTemplateDto) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.updateTemplate(companyId, id, dto);
    }

    @Roles('admin', 'super_admin')
    @Delete(':id')
    removeTemplate(@CurrentUser() user: any, @Param('id') id: string) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.removeTemplate(companyId, id);
    }

    // --- Translations ---
    @Roles('admin', 'super_admin')
    @Post('templates/:id/translations')
    addTranslation(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: CreateWhatsappTemplateTranslationDto) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.addTranslation(companyId, id, dto);
    }

    @Roles('admin', 'super_admin')
    @Get('templates/:templateId/translations/:id/sync')
    syncTranslationStatus(@CurrentUser() user: any, @Param('templateId') templateId: string, @Param('id') id: string) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.syncTemplateStatus(companyId, templateId, id);
    }

    @Roles('admin', 'super_admin')
    @Post('templates/:id/translate-bulk')
    translateBulk(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: BulkTranslateTemplateDto) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.translateBulk(companyId, id, dto);
    }

    @Roles('admin', 'super_admin')
    @Post('templates/translate')
    translateTemplate(@Body() dto: TranslateTemplateDto) {
        return { message: "Use the bulk translator instead" };
    }

    // --- Rules ---
    @Roles('admin', 'super_admin')
    @Post('rules')
    createRule(@CurrentUser() user: any, @Body() dto: CreateWhatsappRuleDto) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.createRule(companyId, dto);
    }

    @Roles('admin', 'super_admin')
    @Get('rules')
    findAllRules(@CurrentUser() user: any) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.findAllRules(companyId);
    }

    @Roles('admin', 'super_admin')
    @Patch('rules/:id')
    updateRule(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateWhatsappRuleDto) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.updateRule(companyId, id, dto);
    }

    @Roles('admin', 'super_admin')
    @Delete('rules/:id')
    removeRule(@CurrentUser() user: any, @Param('id') id: string) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.removeRule(companyId, id);
    }
    @Roles('admin', 'super_admin')
    @Post('rules/preview')
    previewRule(@CurrentUser() user: any, @Body() dto: { eventName: string; systemData: any; targetLangCode?: string }) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.templateService.previewRule(companyId, dto.eventName, dto.systemData, dto.targetLangCode);
    }
}
