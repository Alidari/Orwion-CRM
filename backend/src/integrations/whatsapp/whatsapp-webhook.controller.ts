import { Controller, Post, Res, Body, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { WhatsappService } from './whatsapp.service';
import { WhatsappGateway } from './whatsapp.gateway';

// Keywords that trigger automatic GuestRequest creation
const AUTO_REQUEST_KEYWORDS = [
    'yardım', 'yardim', 'sorun', 'problem', 'arıza', 'ariza', 'bozuk',
    'çalışmıyor', 'calismiyor', 'istiyorum', 'lazım', 'lazim',
    'lütfen', 'lutfen', 'talep', 'rica', 'help', 'broken', 'issue',
    'request', 'please', 'need', 'not working',
];

@Controller('integrations/whatsapp/webhooks')
export class WhatsappWebhookController {
    private readonly logger = new Logger(WhatsappWebhookController.name);

    constructor(
        private prisma: PrismaService,
        private whatsappService: WhatsappService,
        private gateway: WhatsappGateway,
    ) { }

    @Post('status')
    async handleStatusCallback(@Body() body: any, @Res() res: Response) {
        this.logger.log(`Received Twilio Status Callback: ${JSON.stringify(body)}`);

        const { MessageSid, MessageStatus, ErrorMessage } = body;

        if (MessageSid && MessageStatus) {
            try {
                let mappedStatus = MessageStatus.toLowerCase();
                if (mappedStatus === 'undelivered') {
                    mappedStatus = 'failed';
                }

                await this.prisma.whatsappMessage.update({
                    where: { twilioMessageSid: MessageSid },
                    data: {
                        status: mappedStatus,
                        errorMessage: ErrorMessage || null,
                    }
                });

                this.logger.log(`Updated message ${MessageSid} status to ${mappedStatus}`);
            } catch (error) {
                this.logger.warn(`Could not update status for message sid ${MessageSid}: ${error.message}`);
            }
        }

        return res.status(200).send('OK');
    }

    @Post('inbound')
    async handleInboundMessage(@Body() body: any, @Res() res: Response) {
        this.logger.log(`Received Twilio Inbound Message`);

        const { From, Body: MessageBody, MessageSid } = body;

        // Twilio from format: whatsapp:+1234567890
        const phone = From ? From.replace('whatsapp:', '') : null;

        if (phone && MessageBody) {
            try {
                const guest = await this.prisma.guest.findFirst({
                    where: {
                        phone: {
                            contains: phone.replace('+', '')
                        }
                    },
                    orderBy: { createdAt: 'desc' }
                });

                if (guest) {
                    // Find or create conversation
                    let conversation = await this.prisma.whatsappConversation.findUnique({
                        where: {
                            companyId_guestId: {
                                companyId: guest.companyId,
                                guestId: guest.id
                            }
                        }
                    });

                    if (!conversation) {
                        conversation = await this.prisma.whatsappConversation.create({
                            data: {
                                companyId: guest.companyId,
                                guestId: guest.id,
                                status: 'active'
                            }
                        });
                    } else {
                        await this.prisma.whatsappConversation.update({
                            where: { id: conversation.id },
                            data: {
                                lastMessageAt: new Date(),
                                status: 'active'
                            }
                        });
                    }

                    const savedMessage = await this.prisma.whatsappMessage.create({
                        data: {
                            companyId: guest.companyId,
                            guestId: guest.id,
                            conversationId: conversation.id,
                            direction: 'inbound',
                            status: 'received',
                            content: MessageBody,
                            twilioMessageSid: MessageSid
                        }
                    });

                    this.logger.log(`Saved inbound message from guest ${guest.id}`);

                    // Emit real-time event to connected admin clients
                    this.gateway.emitNewInboundMessage(guest.companyId, guest.id, {
                        id: savedMessage.id,
                        direction: 'inbound',
                        status: 'received',
                        content: MessageBody,
                        createdAt: savedMessage.createdAt,
                        guestId: guest.id,
                        guestName: guest.name,
                        guestRoom: guest.roomNumber,
                    });

                    // Auto-create GuestRequest if message contains help keywords
                    const lowerContent = MessageBody.toLowerCase();
                    const hasKeyword = AUTO_REQUEST_KEYWORDS.some(kw => lowerContent.includes(kw));

                    if (hasKeyword) {
                        this.logger.log(`Auto-creating GuestRequest from inbound message of guest ${guest.id}`);

                        const guestRequest = await this.prisma.guestRequest.create({
                            data: {
                                guestName: guest.name,
                                roomNumber: guest.roomNumber,
                                guestPhone: guest.phone,
                                originalMessage: MessageBody,
                                department: 'Genel',
                                priority: 'medium',
                                status: 'pending',
                                source: 'whatsapp',
                                companyId: guest.companyId,
                            }
                        });

                        this.logger.log(`Auto-created GuestRequest ${guestRequest.id}`);

                        // Emit a notification to admins in this company
                        this.gateway.emitNotification(guest.companyId, {
                            title: '📩 Yeni WhatsApp Talebi',
                            body: `${guest.name} (Oda ${guest.roomNumber}): "${MessageBody.substring(0, 80)}${MessageBody.length > 80 ? '...' : ''}"`,
                            type: 'whatsapp_guest_request',
                        });
                    }

                } else {
                    this.logger.warn(`Received inbound message from unknown number: ${phone}`);
                }

            } catch (error) {
                this.logger.error(`Error processing inbound message: ${error.message}`, error.stack);
            }
        }

        // TwiML empty response
        const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response></Response>`;
        return res.type('text/xml').status(200).send(twiml);
    }
}
