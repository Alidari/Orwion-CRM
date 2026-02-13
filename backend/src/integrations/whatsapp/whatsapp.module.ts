import { Module, Global } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { ConfigModule } from '@nestjs/config';

@Global()
@Module({
    imports: [ConfigModule],
    providers: [WhatsappService],
    exports: [WhatsappService],
})
export class WhatsappModule { }
