import { Controller, Post, Res, Body, Logger, UseGuards } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import type { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { WhatsappGateway } from './whatsapp.gateway';
import { TwilioSignatureGuard } from './guards/twilio-signature.guard';
import type { WhatsappAiJobData } from './whatsapp-ai.processor';

@UseGuards(TwilioSignatureGuard)
@Controller('integrations/whatsapp/webhooks')
export class WhatsappWebhookController {
    private readonly logger = new Logger(WhatsappWebhookController.name);

    constructor(
        private prisma: PrismaService,
        private gateway: WhatsappGateway,
        @InjectQueue('whatsapp-ai') private readonly aiQueue: Queue,
    ) { }

    /**
     * POST /api/integrations/whatsapp/webhooks/status
     * Twilio calls this when a message's delivery status changes (sent, delivered, read, failed).
     */
    @Post('status')
    async handleStatusCallback(@Body() body: any, @Res() res: Response) {
        this.logger.log(`Received Twilio Status Callback: ${JSON.stringify(body)}`);

        const { MessageSid, MessageStatus, ErrorMessage } = body;

        if (MessageSid && MessageStatus) {
            try {
                let mappedStatus = MessageStatus.toLowerCase();
                // Twilio uses "undelivered" — map to our internal "failed"
                if (mappedStatus === 'undelivered') {
                    mappedStatus = 'failed';
                }

                const updatedMsg = await this.prisma.whatsappMessage.update({
                    where: { twilioMessageSid: MessageSid },
                    data: {
                        status: mappedStatus,
                        errorMessage: ErrorMessage || null,
                    },
                });

                this.logger.log(`Updated message ${MessageSid} status to ${mappedStatus}`);

                // ── Mesaj iletildi/okundu → GuestReservation.welcomeSent = true ──
                const delivered = ['delivered', 'read'].includes(mappedStatus);
                if (delivered && updatedMsg.guestId) {
                    try {
                        await this.prisma.guestReservation.updateMany({
                            where: {
                                guestId: updatedMsg.guestId,
                                status: 'active',
                            },
                            data: { welcomeSent: true },
                        });
                        this.logger.log(`GuestReservation welcomeSent=true for guest ${updatedMsg.guestId} (${mappedStatus})`);
                    } catch (e) {
                        this.logger.warn(`Could not mark welcomeSent for guest ${updatedMsg.guestId}: ${e.message}`);
                    }
                }

                // Emit real-time status update to the admin UI
                this.gateway.emitMessageStatusUpdate(updatedMsg.companyId, MessageSid, mappedStatus);
            } catch (error) {
                // Log but don't throw — Twilio expects 200 to stop retrying
                this.logger.warn(`Could not update status for message SID ${MessageSid}: ${error.message}`);
            }
        }

        return res.status(200).send('OK');
    }

    /**
     * POST /api/integrations/whatsapp/webhooks/inbound
     * Twilio calls this when a guest sends us a WhatsApp message.
     * Saves the message, updates conversation, then dispatches AI analysis to background queue.
     */
    @Post('inbound')
    async handleInboundMessage(@Body() body: any, @Res() res: Response) {
        this.logger.log(`Received Twilio Inbound Message`);

        const { From, Body: MessageBody, MessageSid } = body;

        // Twilio format: "whatsapp:+905551234567" → "+905551234567"
        const phone = From ? From.replace('whatsapp:', '') : null;

        if (phone && MessageBody) {
            try {
                // Match phone against guests — strip the leading '+' for partial match flexibility
                const phoneDigits = phone.replace('+', '');
                const guest = await this.prisma.guest.findFirst({
                    where: {
                        phone: { contains: phoneDigits },
                    },
                    include: {
                        reservations: {
                            where: { status: 'active' },
                            orderBy: { checkInDate: 'desc' },
                            take: 1,
                        },
                    },
                    orderBy: { createdAt: 'desc' },
                });
                const activeRes = guest?.reservations?.[0];

                if (guest) {
                    // ── 1. Upsert Conversation ──────────────────────────────
                    const conversation = await this.prisma.whatsappConversation.upsert({
                        where: {
                            companyId_guestId: {
                                companyId: guest.companyId,
                                guestId: guest.id,
                            },
                        },
                        update: { lastMessageAt: new Date(), status: 'active', unreadCount: { increment: 1 } },
                        create: {
                            companyId: guest.companyId,
                            guestId: guest.id,
                            status: 'active',
                            unreadCount: 1,
                        },
                    });

                    // ── 2. Save inbound message ─────────────────────────────
                    const savedMessage = await this.prisma.whatsappMessage.create({
                        data: {
                            companyId: guest.companyId,
                            guestId: guest.id,
                            conversationId: conversation.id,
                            direction: 'inbound',
                            status: 'received',
                            content: MessageBody,
                            twilioMessageSid: MessageSid,
                        },
                    });

                    this.logger.log(`Saved inbound message ${savedMessage.id} from guest ${guest.id}`);

                    // ── 3. Real-time push to admin UI ───────────────────────
                    this.gateway.emitNewInboundMessage(guest.companyId, guest.id, {
                        id: savedMessage.id,
                        direction: 'inbound',
                        status: 'received',
                        content: MessageBody,
                        createdAt: savedMessage.createdAt,
                        guestId: guest.id,
                        guestName: guest.name,
                        guestRoom: activeRes?.roomNumber || '-',
                    });

                    // ── 4. Dispatch AI analysis to background queue ─────────
                    const jobData: WhatsappAiJobData = {
                        messageId: savedMessage.id,
                        content: MessageBody,
                        guestId: guest.id,
                        guestName: guest.name,
                        roomNumber: activeRes?.roomNumber || '',
                        companyId: guest.companyId,
                    };

                    await this.aiQueue.add('process-inbound', jobData, {
                        attempts: 3,
                        backoff: { type: 'exponential', delay: 2000 },
                        removeOnComplete: true,
                        removeOnFail: false,
                    });

                    this.logger.log(`Dispatched AI analysis job for message ${savedMessage.id}`);
                } else {
                    // ── Unknown number handling ─────────────────────────────
                    this.logger.warn(`Inbound message from UNKNOWN number: ${phone} — no matching guest found`);

                    // Notify SuperAdmin via WebSocket so the message isn't silently lost
                    // TODO (Future): Store in UnknownWhatsappMessage table + SuperAdmin panel "Unmatched Messages"
                    this.gateway.emitNotification('super_admin', {
                        title: '📱 Bilinmeyen Numara',
                        body: `${phone} numaralı kişiden mesaj geldi, hiçbir misafirle eşleşmedi: "${MessageBody.substring(0, 100)}${MessageBody.length > 100 ? '...' : ''}"`,
                        type: 'unknown_whatsapp_number',
                    });
                }
            } catch (error) {
                this.logger.error(`Error processing inbound message: ${error.message}`, error.stack);
            }
        }

        // Twilio requires a TwiML response (even empty) to acknowledge receipt
        const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response></Response>`;
        return res.type('text/xml').status(200).send(twiml);
    }
}
