import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { BullBoardModule } from '@bull-board/nestjs';
import { ExpressAdapter } from '@bull-board/express';
import { BullAdapter } from '@bull-board/api/bullAdapter';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { ClsModule, ClsService } from 'nestjs-cls';
import { AuditLogModule } from './audit-log/audit-log.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { TestAwareThrottlerGuard } from './common/guards/test-aware-throttler.guard';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { CompanyModule } from './company/company.module';
import { AssetModule } from './asset/asset.module';
import { TicketModule } from './ticket/ticket.module';
import { ServiceFormModule } from './service-form/service-form.module';
import { ProposalModule } from './proposal/proposal.module';
import { GuestRequestModule } from './guest-request/guest-request.module';
import { InventoryModule } from './inventory/inventory.module';
import { NotificationModule } from './notification/notification.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { LlmModule } from './integrations/llm/llm.module';
import { WhatsappModule } from './integrations/whatsapp/whatsapp.module';
import { BarStockModule } from './bar-stock/bar-stock.module';
import { ReservationsModule } from './reservations/reservations.module';
import { ReviewsModule } from './reviews/reviews.module';
import { MenuModule } from './menu/menu.module';
import { UploadModule } from './upload/upload.module';
import { CrmModule } from './crm/crm.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { SurveysModule } from './surveys/surveys.module';
import { SetupModule } from './setup/setup.module';
import { ReportsModule } from './reports/reports.module';
import { DemoModule } from './demo/demo.module';
import { LoggerModule } from './common/logger/logger.module';
import { DepartmentsModule } from './departments/departments.module';
import * as path from 'path';

import { APP_INTERCEPTOR, APP_GUARD } from '@nestjs/core';
import { TenantInterceptor } from './common/interceptors/tenant.interceptor';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ClsModule.forRoot({
      global: true,
      middleware: { mount: true },
    }),
    // ─── Güvenlik: Global Rate Limiting ───
    ThrottlerModule.forRoot({
      // İstek anında kontrol (guard shouldSkip ile çift koruma; bazı ortamlarda env gecikmesi olabiliyor)
      skipIf: () =>
        process.env.NODE_ENV === 'test' ||
        process.env.E2E_THROTTLE_OFF === '1' ||
        process.env.E2E_THROTTLE_OFF === 'true',
      throttlers: [
        {
          name: 'default', // @Throttle({ default: ... }) ile eşleşmesi için
          ttl: 60000,
          limit: 100,
        },
      ],
    }),
    BullModule.forRoot((() => {
      const redisUrl = process.env.REDIS_URL;
      if (redisUrl) {
        // Parse full URL: redis://user:password@host:port/db
        const parsed = new URL(redisUrl);
        return {
          redis: {
            host: parsed.hostname,
            port: parseInt(parsed.port || '6379', 10),
            password: parsed.password || undefined,
            username: parsed.username && parsed.username !== 'default' ? parsed.username : undefined,
            db: parsed.pathname ? parseInt(parsed.pathname.replace('/', '') || '0', 10) : 0,
          },
        };
      }
      return {
        redis: {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379', 10),
          password: process.env.REDIS_PASSWORD || undefined,
        },
      };
    })()),
    BullBoardModule.forRoot({
      route: '/admin/queues',
      adapter: ExpressAdapter,
    }),
    BullBoardModule.forFeature(
      { name: 'whatsapp-translation', adapter: BullAdapter },
      { name: 'whatsapp-outbound', adapter: BullAdapter }
    ),
    PrismaModule,
    AuthModule,
    UserModule,
    CompanyModule,
    AssetModule,
    TicketModule,
    ServiceFormModule,
    ProposalModule,
    GuestRequestModule,
    InventoryModule,
    NotificationModule,
    DashboardModule,
    LlmModule,
    WhatsappModule,
    BarStockModule,
    ReservationsModule,
    ReviewsModule,
    MenuModule,
    UploadModule,
    CrmModule,
    SurveysModule,
    SetupModule,
    AuditLogModule,
    ReportsModule,
    DemoModule,
    LoggerModule,
    DepartmentsModule,
    ServeStaticModule.forRoot({
      rootPath: path.join(process.cwd(), 'uploads'),
      serveRoot: '/api/files',
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // ─── Güvenlik: Throttler Guard (test / E2E_THROTTLE_OFF iken devre dışı) ───
    {
      provide: APP_GUARD,
      useClass: TestAwareThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TenantInterceptor,
    },
  ],
})
export class AppModule { }
