import { Module } from '@nestjs/common';
import { ServiceFormService } from './service-form.service';
import { ServiceFormController } from './service-form.controller';

@Module({
  providers: [ServiceFormService],
  controllers: [ServiceFormController]
})
export class ServiceFormModule {}
