import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TranslationService } from '../llm/translation.service';
import { WhatsappService } from './whatsapp.service';
import { CreateWhatsappTemplateDto, UpdateWhatsappTemplateDto, CreateWhatsappRuleDto, UpdateWhatsappRuleDto, BulkTranslateTemplateDto, CreateWhatsappTemplateTranslationDto } from './whatsapp-template.dto';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { TranslationJobData } from './whatsapp-translation.processor';

@Injectable()
export class WhatsappTemplateService {
    private readonly logger = new Logger(WhatsappTemplateService.name);

    constructor(
        private prisma: PrismaService,
        private translationService: TranslationService,
        private whatsappService: WhatsappService,
        @InjectQueue('whatsapp-translation') private translationQueue: Queue,
        @InjectQueue('whatsapp-outbound') private outboundQueue: Queue
    ) { }

    // Languages
    async findAllLanguages(companyId: string) {
        return this.prisma.language.findMany({
            where: { companyId, isActive: true },
            orderBy: { name: 'asc' },
        });
    }

    // Templates (Group)
    async createTemplate(companyId: string, dto: CreateWhatsappTemplateDto) {
        return (this.prisma as any).whatsappTemplate.create({
            data: {
                ...dto,
                companyId,
            }
        });
    }

    // Translations
    async addTranslation(companyId: string, templateId: string, dto: CreateWhatsappTemplateTranslationDto) {
        const template = await this.findTemplateById(companyId, templateId);
        const language = await this.prisma.language.findUnique({ where: { id: dto.languageId } });

        const langCode = language?.code || 'en';
        const contentName = `${template.name}_${langCode}_${Date.now()}`.substring(0, 255).replace(/[^a-zA-Z0-9_]/g, '_');

        // Parse variables and example values from parent template
        let parsedVariables: Record<string, string> = {};
        try {
            const t = template as any;
            if (t.variables && t.exampleValues) {
                const variableNames = JSON.parse(t.variables) as string[]; // e.g. ["1", "otelAdi"]
                const exampleValues = JSON.parse(t.exampleValues) as Record<string, string>; // e.g. {"1": "...", "otelAdi": "..."}

                variableNames.forEach(varName => {
                    parsedVariables[varName] = exampleValues[varName] || "Örnek Veri";
                });
            }
        } catch (e) {
            this.logger.error(`Failed to parse variables for template ${templateId}: ${e.message}`);
        }

        let twilioSid: string | null = null;
        let initialStatus = 'PENDING';

        try {
            twilioSid = await this.whatsappService.createContentTemplate(
                contentName,
                langCode,
                (template as any).category || 'UTILITY',
                dto.content,
                parsedVariables
            );
        } catch (e) {
            this.logger.error(`Twilio Error for template translation: ${e.message}`);
            initialStatus = 'REJECTED';
        }

        return this.prisma.whatsappTemplateTranslation.create({
            data: {
                templateId,
                languageId: dto.languageId,
                content: dto.content,
                twilioTemplateId: twilioSid,
                status: initialStatus
            }
        });
    }

    async findAllTemplates(companyId: string) {
        return this.prisma.whatsappTemplate.findMany({
            where: { companyId },
            include: {
                translations: {
                    include: { language: true }
                }
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    async findTemplateById(companyId: string, id: string) {
        const template = await this.prisma.whatsappTemplate.findUnique({
            where: { id },
            include: {
                translations: {
                    include: { language: true }
                }
            },
        });
        if (!template || template.companyId !== companyId) {
            throw new NotFoundException('Template not found');
        }
        return template;
    }

    async updateTemplate(companyId: string, id: string, dto: UpdateWhatsappTemplateDto) {
        await this.findTemplateById(companyId, id);
        return this.prisma.whatsappTemplate.update({
            where: { id },
            data: dto,
        });
    }

    async removeTemplate(companyId: string, id: string) {
        await this.findTemplateById(companyId, id);

        // Remove rules associated with the template first
        await this.prisma.whatsappRule.deleteMany({
            where: { templateId: id, companyId }
        });

        return this.prisma.whatsappTemplate.delete({
            where: { id },
        });
    }

    async syncTemplateStatus(companyId: string, templateId: string, translationId: string) {
        await this.findTemplateById(companyId, templateId); // verify ownership

        const translation = await this.prisma.whatsappTemplateTranslation.findUnique({
            where: { id: translationId }
        });

        if (!translation || !translation.twilioTemplateId) {
            throw new BadRequestException('Translation does not have a Twilio ID to sync.');
        }

        const twilioStatus = await this.whatsappService.getTemplateApprovalStatus(translation.twilioTemplateId);

        if (!twilioStatus) {
            throw new BadRequestException('Failed to fetch status from Twilio.');
        }

        const updated = await this.prisma.whatsappTemplateTranslation.update({
            where: { id: translationId },
            data: {
                status: twilioStatus.status.toUpperCase(), // e.g. APPROVED, REJECTED, PENDING
                rejectionReason: twilioStatus.reason || null
            },
            include: { language: true }
        });

        return updated;
    }

    // Rules
    async createRule(companyId: string, dto: CreateWhatsappRuleDto) {
        await this.findTemplateById(companyId, dto.templateId); // ensure template belongs to company

        const existing = await this.prisma.whatsappRule.findUnique({
            where: {
                companyId_triggerEvent: {
                    companyId,
                    triggerEvent: dto.triggerEvent,
                },
            },
        });

        if (existing) {
            throw new BadRequestException(`Rule for event ${dto.triggerEvent} already exists`);
        }

        return this.prisma.whatsappRule.create({
            data: { ...dto, companyId },
        });
    }

    async findAllRules(companyId: string) {
        return this.prisma.whatsappRule.findMany({
            where: { companyId },
            include: {
                template: {
                    include: { translations: { include: { language: true } } }
                }
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    async updateRule(companyId: string, id: string, dto: UpdateWhatsappRuleDto) {
        const rule = await this.prisma.whatsappRule.findUnique({ where: { id } });
        if (!rule || rule.companyId !== companyId) {
            throw new NotFoundException('Rule not found');
        }

        if (dto.templateId) {
            await this.findTemplateById(companyId, dto.templateId);
        }

        return this.prisma.whatsappRule.update({
            where: { id },
            data: dto,
        });
    }

    async removeRule(companyId: string, id: string) {
        const rule = await this.prisma.whatsappRule.findUnique({ where: { id } });
        if (!rule || rule.companyId !== companyId) {
            throw new NotFoundException('Rule not found');
        }
        return this.prisma.whatsappRule.delete({
            where: { id },
        });
    }

    // Translation Queue
    async translateBulk(companyId: string, templateId: string, dto: BulkTranslateTemplateDto) {
        const template = await this.findTemplateById(companyId, templateId);

        // Find existing source text to translate from. E.g. pick English or TR as source.
        const sourceTranslation = (template as any).translations.find(t => t.content && t.content.trim() !== '');
        if (!sourceTranslation) {
            throw new BadRequestException("No source translation exists to translate from.");
        }

        const targetLanguages = await this.prisma.language.findMany({
            where: { id: { in: dto.languageIds }, companyId }
        });

        for (const lang of targetLanguages) {
            // Avoid translating to the same language
            if (lang.id === sourceTranslation.languageId) continue;

            const jobData: TranslationJobData = {
                templateId: template.id,
                sourceLanguageCode: sourceTranslation.language.code,
                targetLanguageCode: lang.code,
                targetLanguageId: lang.id,
                content: sourceTranslation.content,
                category: (template as any).category,
                variables: null,
                exampleValues: null,
                companyId: template.companyId,
                name: template.name
            };

            await this.translationQueue.add(jobData);
        }

        return { message: "Translations queued successfully" };
    }

    // Core sending logic (now with Queue support)
    async processRuleAndSend(companyId: string, eventName: string, toPhone: string, systemData: Record<string, any>, sourceId: string, targetLangCode?: string) {
        if (!toPhone) return false;

        const rule = await (this.prisma as any).whatsappRule.findUnique({
            where: {
                companyId_triggerEvent: { companyId, triggerEvent: eventName },
            },
            include: {
                template: {
                    include: {
                        translations: {
                            include: { language: true }
                        }
                    }
                }
            },
        });

        if (!rule || !rule.isActive || !rule.template) {
            this.logger.debug(`No active rule found for event ${eventName} in company ${companyId}`);
            return false;
        }

        // Map variables using variableMapping
        const mappedVariables: Record<string, string> = {};
        if (rule.variableMapping) {
            try {
                const mapping = JSON.parse(rule.variableMapping) as Record<string, string>;
                for (const [tplVar, sysVar] of Object.entries(mapping)) {
                    mappedVariables[tplVar] = String(systemData[sysVar] || '');
                }
            } catch (e) {
                this.logger.error(`Failed to parse variableMapping for rule ${rule.id}: ${e.message}`);
            }
        }

        // Add to background queue for sending
        await this.outboundQueue.add({
            companyId,
            templateId: rule.templateId,
            toPhone,
            mappedVariables,
            targetLangCode,
            ruleId: rule.id,
            sourceId
        }, {
            attempts: 5,
            backoff: { type: 'exponential', delay: 10000 },
            removeOnComplete: { count: 50 }
        });

        this.logger.log(`Outbound message queued for event ${eventName} to ${toPhone}`);
        return true;
    }
    // Preview logic
    async previewRule(companyId: string, eventName: string, systemData: Record<string, any>, targetLangCode?: string) {
        const rule = await (this.prisma as any).whatsappRule.findUnique({
            where: {
                companyId_triggerEvent: { companyId, triggerEvent: eventName },
            },
            include: {
                template: {
                    include: {
                        translations: {
                            include: { language: true }
                        }
                    }
                }
            },
        });

        if (!rule || !rule.template) {
            return { content: null, templateName: null, error: 'Kural bulunamadı' };
        }

        // Find translation
        let translation = rule.template.translations.find(t =>
            t.language.code === targetLangCode
        );

        if (!translation) {
            translation = rule.template.translations.find(t => t.language.code === 'en') || rule.template.translations[0];
        }

        if (!translation) {
            return { content: null, templateName: rule.template.name, error: 'Çeviri bulunamadı' };
        }

        // Map variables
        const mappedVariables: Record<string, string> = {};
        if (rule.variableMapping) {
            try {
                const mapping = JSON.parse(rule.variableMapping) as Record<string, string>;
                for (const [tplVar, sysVar] of Object.entries(mapping)) {
                    mappedVariables[tplVar] = String(systemData[sysVar] || `[${sysVar}]`);
                }
            } catch (e) { }
        }

        // Fill content
        let messageBody = translation.content;
        for (const [key, value] of Object.entries(mappedVariables)) {
            const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
            messageBody = messageBody.replace(regex, value);
        }

        return {
            content: messageBody,
            templateName: rule.template.name,
            language: translation.language.name,
            status: translation.status
        };
    }
}
