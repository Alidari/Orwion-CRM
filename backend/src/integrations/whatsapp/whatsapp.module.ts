import { Module, Global } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { WhatsappTemplateService } from './whatsapp-template.service';
import { WhatsappTemplateController } from './whatsapp-template.controller';
import { WhatsappWebhookController } from './whatsapp-webhook.controller';
import { WhatsappConversationsController } from './whatsapp-conversations.controller';
import { WhatsappConversationsService } from './whatsapp-conversations.service';
import { WhatsappGateway } from './whatsapp.gateway';
import { ConfigModule } from '@nestjs/config';

import { BullModule } from '@nestjs/bull';
import { WhatsappTranslationProcessor } from './whatsapp-translation.processor';
import { WhatsappOutboundProcessor } from './whatsapp-outbound.processor';
import { WhatsappAiProcessor } from './whatsapp-ai.processor';
import { WorkflowService } from './workflow.service';
import { WorkflowController } from './workflow.controller';
import { LlmModule } from '../llm/llm.module';

@Global()
@Module({
    imports: [
        ConfigModule,
        BullModule.registerQueue(
            { name: 'whatsapp-translation' },
            { name: 'whatsapp-outbound' },
            { name: 'whatsapp-ai' },
        ),
        LlmModule,
    ],
    controllers: [WhatsappTemplateController, WhatsappWebhookController, WhatsappConversationsController, WorkflowController],
    providers: [
        WhatsappService,
        WhatsappTemplateService,
        WhatsappTranslationProcessor,
        WhatsappOutboundProcessor,
        WhatsappAiProcessor,
        WhatsappConversationsService,
        WhatsappGateway,
        WorkflowService,
    ],
    exports: [WhatsappService, WhatsappTemplateService, WhatsappConversationsService, WhatsappGateway, WorkflowService],
})
export class WhatsappModule { }
