import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';
import axios from 'axios';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class WhatsappService {
    private client: Twilio;
    private fromNumber: string;
    private accountSid: string;
    private authToken: string;
    private readonly logger = new Logger(WhatsappService.name);
    private readonly statusCallbackUrl: string;

    constructor(
        private configService: ConfigService,
        private prisma: PrismaService
    ) {
        this.accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID') || '';
        this.authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN') || '';
        this.fromNumber = this.configService.get<string>('TWILIO_WHATSAPP_NUMBER') || '';

        // This should point to your public URL where Twilio can send callbacks
        const appUrl = this.configService.get<string>('APP_URL') || 'http://localhost:3001';
        this.statusCallbackUrl = `${appUrl}/api/integrations/whatsapp/webhooks/status`;

        if (this.accountSid && this.authToken && this.fromNumber) {
            this.client = new Twilio(this.accountSid, this.authToken);
        } else {
            this.logger.warn('Twilio credentials not found. WhatsApp messages will not be sent.');
        }
    }

    async sendMessage(to: string, message: string, companyId?: string, guestId?: string): Promise<string | null> {
        if (!this.client) {
            this.logger.warn(`Mock sending WhatsApp to ${to}: ${message}`);
            return 'mock-sid-' + Date.now();
        }

        try {
            const toFormatted = to.startsWith('whatsapp:') ? to : `whatsapp:${to.replace('+', '')}`;
            const fromFormatted = this.fromNumber.startsWith('whatsapp:') ? this.fromNumber : `whatsapp:${this.fromNumber}`;

            const messageOptions: any = {
                body: message,
                from: fromFormatted,
                to: toFormatted,
            };

            if (this.statusCallbackUrl && !this.statusCallbackUrl.includes('localhost')) {
                messageOptions.statusCallback = this.statusCallbackUrl;
            }

            const res = await this.client.messages.create(messageOptions);
            this.logger.log(`WhatsApp message sent to ${to} with SID ${res.sid}`);

            if (companyId && guestId) {
                const conversationId = await this.getOrCreateConversationId(companyId, guestId);
                await this.prisma.whatsappMessage.create({
                    data: {
                        companyId,
                        guestId,
                        conversationId,
                        direction: 'outbound',
                        status: res.status === 'queued' ? 'queued' : 'sent',
                        content: message,
                        twilioMessageSid: res.sid,
                    }
                });
            }

            return res.sid;
        } catch (error) {
            this.logger.error(`Failed to send WhatsApp message to ${to}. Error: ${error.message}`);
            return null;
        }
    }

    async sendTemplateMessage(to: string, contentSid: string, variables: Record<string, string>, companyId?: string, guestId?: string, body?: string): Promise<string | null> {
        if (!this.client) {
            this.logger.warn(`Mock sending WhatsApp Template ${contentSid} to ${to} with vars: ${JSON.stringify(variables)}`);
            return 'mock-template-sid-' + Date.now();
        }

        try {
            const toFormatted = to.startsWith('whatsapp:') ? to : `whatsapp:${to.replace('+', '')}`;
            const fromFormatted = this.fromNumber.startsWith('whatsapp:') ? this.fromNumber : `whatsapp:${this.fromNumber}`;

            const messageOptions: any = {
                contentSid: contentSid,
                from: fromFormatted,
                to: toFormatted,
                contentVariables: JSON.stringify(variables),
            };

            if (this.statusCallbackUrl && !this.statusCallbackUrl.includes('localhost')) {
                messageOptions.statusCallback = this.statusCallbackUrl;
            }

            const res = await this.client.messages.create(messageOptions);
            this.logger.log(`WhatsApp template message (${contentSid}) sent to ${to} with SID ${res.sid}`);

            if (companyId && guestId) {
                const conversationId = await this.getOrCreateConversationId(companyId, guestId);
                await this.prisma.whatsappMessage.create({
                    data: {
                        companyId,
                        guestId,
                        conversationId,
                        direction: 'outbound',
                        status: res.status === 'queued' ? 'queued' : 'sent',
                        content: body || `[Template: ${contentSid}]`,
                        templateSid: contentSid,
                        twilioMessageSid: res.sid,
                    }
                });
            }

            return res.sid;
        } catch (error) {
            this.logger.error(`Failed to send WhatsApp template message to ${to}. Error: ${error.message}`);
            return null;
        }
    }

    async createContentTemplate(name: string, language: string, category: string, body: string, examples: Record<string, string>) {
        if (!this.accountSid || !this.authToken) {
            throw new Error('Twilio credentials are not configured');
        }

        const auth = Buffer.from(`${this.accountSid}:${this.authToken}`).toString('base64');
        const headers = {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/json'
        };

        // 1. Create content template
        const contentUrl = 'https://content.twilio.com/v1/Content';
        const variables = Object.fromEntries(Object.entries(examples).map(([k, v]) => [k, v || 'example']));

        const contentPayload = {
            friendly_name: name,
            language: language,
            variables: Object.keys(variables).length > 0 ? variables : undefined,
            types: {
                'twilio/text': { body }
            }
        };

        let sid = '';
        try {
            const contentRes = await axios.post(contentUrl, contentPayload, { headers });
            sid = contentRes.data.sid;
        } catch (e) {
            this.logger.error('Failed to create Twilio Content: ' + e.message);
            throw new Error('Twilio Content API Error: ' + e.message);
        }

        // 2. Submit for WhatsApp approval
        const approvalUrl = `https://content.twilio.com/v1/Content/${sid}/ApprovalRequests/whatsapp`;
        const approvalPayload = {
            name: name.substring(0, 250).replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase(),
            category: category
        };

        try {
            await axios.post(approvalUrl, approvalPayload, { headers });
        } catch (e) {
            this.logger.error('Failed to submit WhatsApp approval: ' + e.message);
            throw new Error('Twilio Approval API Error: ' + e.message);
        }

        return sid;
    }

    async getTemplateApprovalStatus(sid: string) {
        if (!this.accountSid || !this.authToken) return null;

        const auth = Buffer.from(`${this.accountSid}:${this.authToken}`).toString('base64');
        const headers = { 'Authorization': `Basic ${auth}` };
        const url = `https://content.twilio.com/v1/Content/${sid}/ApprovalRequests`;

        try {
            const res = await axios.get(url, { headers });
            const whatsappRequest = res.data?.whatsapp;
            return whatsappRequest ? { status: whatsappRequest.status.toUpperCase(), reason: whatsappRequest.rejection_reason } : null;
        } catch (e) {
            this.logger.error('Failed to fetch approval status: ' + e.message);
            return null;
        }
    }

    private async getOrCreateConversationId(companyId: string, guestId: string): Promise<string> {
        try {
            const conversation = await (this.prisma as any).whatsappConversation.upsert({
                where: {
                    companyId_guestId: { companyId, guestId }
                },
                update: {
                    lastMessageAt: new Date(),
                    status: 'active'
                },
                create: {
                    companyId,
                    guestId,
                    lastMessageAt: new Date(),
                    status: 'active'
                }
            });
            return conversation.id;
        } catch (error) {
            this.logger.error(`Error in getOrCreateConversationId: ${error.message}`);
            // Fallback: search for it if upsert fails due to some reason
            const existing = await (this.prisma as any).whatsappConversation.findUnique({
                where: { companyId_guestId: { companyId, guestId } }
            });
            return existing?.id;
        }
    }
}
