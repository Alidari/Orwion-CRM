import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { DemoService } from './demo.service';
import { DemoSeedService } from './demo-seed.service';
import { DemoCleanupService } from './demo-cleanup.service';
import { DemoController } from './demo.controller';
import { NotificationModule } from '../notification/notification.module';

@Module({
    imports: [ScheduleModule.forRoot(), NotificationModule],
    providers: [DemoService, DemoSeedService, DemoCleanupService],
    controllers: [DemoController],
    exports: [DemoService],
})
export class DemoModule { }
