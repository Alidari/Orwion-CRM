import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DemoService } from './demo.service';

@Injectable()
export class DemoCleanupService {
    private readonly logger = new Logger(DemoCleanupService.name);

    constructor(private demoService: DemoService) { }

    /** Runs every night at 02:00 — cleans up expired demo accounts */
    @Cron('0 2 * * *')
    async handleExpiredDemos() {
        this.logger.log('Running demo cleanup CRON job...');
        const count = await this.demoService.cleanupExpiredDemos();
        this.logger.log(`Demo CRON completed — ${count} expired account(s) cleaned up.`);
    }
}
