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
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
