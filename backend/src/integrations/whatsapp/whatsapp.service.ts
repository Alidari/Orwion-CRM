import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';

@Injectable()
export class WhatsappService {
    private client: Twilio;
    private fromNumber: string;
    private readonly logger = new Logger(WhatsappService.name);

    constructor(private configService: ConfigService) {
        const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
        const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');
        this.fromNumber = this.configService.get<string>('TWILIO_WHATSAPP_NUMBER') || '';

        if (accountSid && authToken && this.fromNumber) {
            this.client = new Twilio(accountSid, authToken);
        } else {
            this.logger.warn('Twilio credentials not found. WhatsApp messages will not be sent.');
        }
    }

    async sendMessage(to: string, message: string): Promise<boolean> {
        if (!this.client) {
            this.logger.warn(`Mock sending WhatsApp to ${to}: ${message}`);
            return false;
        }

        try {
            // Ensure number has 'whatsapp:' prefix
            const toFormatted = to.startsWith('whatsapp:') ? to : `whatsapp:${to.replace('+', '')}`;
            const fromFormatted = this.fromNumber.startsWith('whatsapp:') ? this.fromNumber : `whatsapp:${this.fromNumber}`;

            await this.client.messages.create({
                body: message,
                from: fromFormatted,
                to: toFormatted,
            });
            this.logger.log(`WhatsApp message sent to ${to}`);
            return true;
        } catch (error) {
            this.logger.error(`Failed to send WhatsApp message to ${to}. Error: ${error.message}`);
            if (error.code === 63016 || error.code === 21617) {
                this.logger.warn('Twilio 24h session window closed. Template message required.');
            }
            return false;
        }
    }
}
