import { Controller, Get, Post, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { WhatsappConversationsService } from './whatsapp-conversations.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('crm/conversations')
export class WhatsappConversationsController {
    constructor(private readonly conversationsService: WhatsappConversationsService) { }

    @Roles('admin', 'super_admin', 'technician') // Users dealing with guests
    @Get()
    getConversations(@CurrentUser() user: any) {
        return this.conversationsService.getConversations(user);
    }

    @Roles('admin', 'super_admin', 'technician')
    @Get(':guestId/messages')
    getMessages(@CurrentUser() user: any, @Param('guestId') guestId: string) {
        return this.conversationsService.getMessages(user, guestId);
    }

    @Roles('admin', 'super_admin', 'technician')
    @Post(':guestId/messages')
    sendMessage(
        @CurrentUser() user: any,
        @Param('guestId') guestId: string,
        @Body() body: { content: string }
    ) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.conversationsService.sendMessage(companyId, guestId, body.content);
    }

    @Roles('admin', 'super_admin', 'technician')
    @Post(':guestId/messages/template')
    sendTemplateMessage(
        @CurrentUser() user: any,
        @Param('guestId') guestId: string,
        @Body() body: { templateId: string; languageId: string; variables: Record<string, string> }
    ) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.conversationsService.sendTemplate(companyId, guestId, body.templateId, body.languageId, body.variables);
    }

    @Roles('admin', 'super_admin', 'technician')
    @Patch(':guestId/read')
    markAsRead(
        @CurrentUser() user: any,
        @Param('guestId') guestId: string,
    ) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.conversationsService.markAsRead(companyId, guestId);
    }

    @Roles('admin', 'super_admin')
    @Patch(':guestId/ai-toggle')
    toggleAi(
        @CurrentUser() user: any,
        @Param('guestId') guestId: string,
        @Body() body: { aiEnabled: boolean },
    ) {
        const companyId = user.effectiveCompanyId || user.companyId;
        return this.conversationsService.toggleAi(companyId, guestId, body.aiEnabled);
    }
}
