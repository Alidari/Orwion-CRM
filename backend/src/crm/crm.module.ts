import { Module } from '@nestjs/common';
import { CrmController } from './crm.controller';
import { GuestRequestModule } from '../guest-request/guest-request.module';
import { GuestsService } from './guests.service';
import { GuestsController } from './guests.controller';
import { WhatsappModule } from '../integrations/whatsapp/whatsapp.module';

@Module({
    imports: [GuestRequestModule, WhatsappModule],
    controllers: [CrmController, GuestsController],
    providers: [GuestsService]
})
export class CrmModule { }
