import { Process, Processor } from '@nestjs/bull';
import type { Job } from 'bull';
import { PrismaService } from '../../prisma/prisma.service';
import { WhatsappService } from './whatsapp.service';
import { Logger } from '@nestjs/common';

export interface OutboundMessageJobData {
    companyId: string;
    templateId: string;
    toPhone: string;
    mappedVariables: Record<string, string>;
    targetLangCode?: string;
    ruleId: string;
    sourceId: string; // usually guestId, but can theoretically be reservationId
    guestId?: string; // Add explicit guestId for WhatsappMessage tracking
}

@Processor('whatsapp-outbound')
export class WhatsappOutboundProcessor {
    private readonly logger = new Logger(WhatsappOutboundProcessor.name);

    constructor(
        private prisma: PrismaService,
        private whatsappService: WhatsappService,
    ) { }

    @Process()
    async handleOutboundMessage(job: Job<OutboundMessageJobData>) {
        const { companyId, templateId, toPhone, mappedVariables, targetLangCode, ruleId, sourceId, guestId } = job.data;
        this.logger.log(`Processing outbound message job ${job.id} for rule ${ruleId} to ${toPhone}`);

        try {
            // Fetch template with translations again to get the latest status
            const template = await (this.prisma as any).whatsappTemplate.findUnique({
                where: { id: templateId },
                include: {
                    translations: {
                        include: { language: true }
                    }
                }
            });

            if (!template) {
                throw new Error(`Template ${templateId} not found`);
            }

            // 1. Try to find the requested language that is APPROVED
            let translation = template.translations.find(t =>
                t.status === 'APPROVED' && t.language.code === targetLangCode
            );

            // 2. Fallback to English APPROVED
            if (!translation) {
                translation = template.translations.find(t =>
                    t.status === 'APPROVED' && t.language.code === 'en'
                );
            }

            // 3. Fallback to any APPROVED translation
            if (!translation) {
                translation = template.translations.find(t => t.status === 'APPROVED');
            }

            // 4. PENDING with a Twilio SID (Sandbox often stays PENDING)
            if (!translation) {
                translation = template.translations.find(t => t.status === 'PENDING' && t.twilioTemplateId);
            }

            // 5. RECEIVED with a Twilio SID — Twilio Sandbox returns RECEIVED instead of APPROVED
            if (!translation) {
                translation = template.translations.find(t => t.status === 'RECEIVED' && t.twilioTemplateId);
            }

            if (!translation) {
                // If template is still pending approval on Twilio, we should retry later
                // Bull will handle retries if we throw an error
                this.logger.warn(`No approved or usable translation found for template ${templateId}. Retrying job...`);
                throw new Error('RETRY_PENDING_APPROVAL');
            }

            if (translation.twilioTemplateId) {
                this.logger.log(`Sending template message via Twilio SID ${translation.twilioTemplateId}`);

                // Compile message body for storage
                let compiledBody = translation.content;
                for (const [key, value] of Object.entries(mappedVariables)) {
                    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
                    compiledBody = compiledBody.replace(regex, value || '');
                }

                const sid = await this.whatsappService.sendTemplateMessage(
                    toPhone,
                    translation.twilioTemplateId,
                    mappedVariables,
                    companyId,
                    guestId || sourceId,
                    compiledBody
                );

                if (sid) {
                    await this.updateSourceModelStatus(companyId, sourceId, true);
                    return { success: true, sid };
                }
            } else {
                // Fallback to regular message
                let messageBody = translation.content;
                for (const [key, value] of Object.entries(mappedVariables)) {
                    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
                    messageBody = messageBody.replace(regex, value || '');
                }

                this.logger.log(`Sending regular WhatsApp message (Fallback)`);
                await this.whatsappService.sendMessage(toPhone, messageBody, companyId, guestId || sourceId);
                await this.updateSourceModelStatus(companyId, sourceId, true);
                return { success: true };
            }

        } catch (error) {
            if (error.message === 'RETRY_PENDING_APPROVAL') {
                // Throwing will trigger Bull retry
                throw error;
            }
            this.logger.error(`Failed to process outbound message: ${error.message}`, error.stack);
            throw error;
        }
    }

    /**
     * Updates the welcomeSent or whatsappSent status on the source model (Guest or Reservation)
     */
    private async updateSourceModelStatus(companyId: string, sourceId: string, status: boolean) {
        try {
            // Try updating active GuestReservation (welcomeSent is on GuestReservation, not Guest)
            try {
                const updated = await (this.prisma as any).guestReservation.updateMany({
                    where: { guestId: sourceId, status: 'active' },
                    data: { welcomeSent: status },
                });
                if (updated.count > 0) return;
            } catch (e) {
                // Not a guest or not found
            }

            // Try updating Reservation (restaurant reservation)
            try {
                await (this.prisma as any).reservation.update({
                    where: { id: sourceId },
                    data: { whatsappSent: status },
                });
            } catch (e) {
                // Not a reservation or not found
            }
        } catch (e) {
            this.logger.error(`Error updating source model status for ${sourceId}: ${e.message}`);
        }
    }
}
