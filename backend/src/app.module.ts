import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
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
import * as path from 'path';

import { APP_INTERCEPTOR } from '@nestjs/core';
import { TenantInterceptor } from './common/interceptors/tenant.interceptor';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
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
    ServeStaticModule.forRoot({
      rootPath: path.join(process.cwd(), 'uploads'),
      serveRoot: '/api/files',
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_INTERCEPTOR,
      useClass: TenantInterceptor,
    },
  ],
})
export class AppModule { }
