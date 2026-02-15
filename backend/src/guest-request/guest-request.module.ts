import { Module } from '@nestjs/common';
import { GuestRequestService } from './guest-request.service';
import { GuestRequestController } from './guest-request.controller';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [NotificationModule],
  providers: [GuestRequestService],
  controllers: [GuestRequestController],
  exports: [GuestRequestService]
})
export class GuestRequestModule { }
