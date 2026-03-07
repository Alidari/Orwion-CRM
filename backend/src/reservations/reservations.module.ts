import { Module } from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import { ReservationsController } from './reservations.controller';
import { WhatsappModule } from '../integrations/whatsapp/whatsapp.module';

@Module({
  imports: [WhatsappModule],
  controllers: [ReservationsController],
  providers: [ReservationsService],
})
export class ReservationsModule { }
