import { Process, Processor } from '@nestjs/bull';
import type { Job } from 'bull';
import { PrismaService } from '../../prisma/prisma.service';
import { WhatsappService } from './whatsapp.service';
import { TranslationService } from '../llm/translation.service';
import { Logger } from '@nestjs/common';

export interface TranslationJobData {
    templateId: string;
    sourceLanguageCode: string;
    targetLanguageCode: string;
    targetLanguageId: string;
    content: string;
    category: string;
    variables: string | null;
    exampleValues: string | null;
    companyId: string;
    name: string;
}

@Processor('whatsapp-translation')
export class WhatsappTranslationProcessor {
    private readonly logger = new Logger(WhatsappTranslationProcessor.name);

    constructor(
        private prisma: PrismaService,
        private whatsappService: WhatsappService,
        private translationService: TranslationService,
    ) { }

    @Process()
    async handleTranslation(job: Job<TranslationJobData>) {
        this.logger.log(`Processing translation job ${job.id} for template ${job.data.templateId} to ${job.data.targetLanguageCode}`);

        try {
            // 1. Translate the content via AI
            const prompt = `Translate the following WhatsApp template from ${job.data.sourceLanguageCode} to ${job.data.targetLanguageCode}. 
      Keep the variables (like {{1}}, {{2}}) exactly as they are. 
      Only return the translated text, nothing else.
      
      Text to translate:
      ${job.data.content}`;

            const translatedContent = await this.translationService.translate(job.data.content, job.data.targetLanguageCode);

            // 2. Submit to Twilio Content API for approval
            const contentName = `${job.data.name}_${job.data.targetLanguageCode}_${Date.now()}`.substring(0, 255).replace(/[^a-zA-Z0-9_]/g, '_');

            let parsedVariables = {};
            try {
                if (job.data.variables && job.data.exampleValues) {
                    const variableNames = JSON.parse(job.data.variables) as string[];
                    const exampleValues = JSON.parse(job.data.exampleValues) as Record<string, string>;
                    variableNames.forEach(varName => {
                        parsedVariables[varName] = exampleValues[varName] || "Example";
                    });
                }
            } catch (e) {
                this.logger.error(`Error parsing variables in job ${job.id}: ${e.message}`);
            }

            let twilioSid: string | null = null;
            let status = 'PENDING';

            try {
                twilioSid = await this.whatsappService.createContentTemplate(
                    contentName,
                    job.data.targetLanguageCode,
                    job.data.category,
                    translatedContent,
                    parsedVariables
                );
            } catch (twilioErr) {
                this.logger.error(`Failed to push translation to Twilio: ${twilioErr.message}`);
                status = 'REJECTED'; // Mark local as REJECTED so we know it failed upstream
            }

            // 3. Save to database as a translation entry
            await this.prisma.whatsappTemplateTranslation.create({
                data: {
                    templateId: job.data.templateId,
                    languageId: job.data.targetLanguageId,
                    content: translatedContent,
                    twilioTemplateId: twilioSid,
                    status: status,
                }
            });

            this.logger.log(`Successfully completed translation job ${job.id}`);
            return { success: true, translatedContent };
        } catch (error) {
            this.logger.error(`Failed to process translation job ${job.id}`, error.stack);

            // Attempt to save a failed translation if possible
            try {
                await this.prisma.whatsappTemplateTranslation.create({
                    data: {
                        templateId: job.data.templateId,
                        languageId: job.data.targetLanguageId,
                        content: `Failed to translate: ${error.message}`,
                        status: 'REJECTED',
                        rejectionReason: 'Internal AI Translation Error'
                    }
                });
            } catch (e) { }

            throw error;
        }
    }
}
