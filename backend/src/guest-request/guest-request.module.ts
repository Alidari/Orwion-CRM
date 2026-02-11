import { Module } from '@nestjs/common';
import { GuestRequestService } from './guest-request.service';
import { GuestRequestController } from './guest-request.controller';

@Module({
  providers: [GuestRequestService],
  controllers: [GuestRequestController]
})
export class GuestRequestModule {}
