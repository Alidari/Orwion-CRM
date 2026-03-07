import { Module } from '@nestjs/common';
import { SetupService } from './setup.service';
import { SetupController } from './setup.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';

@Module({
    imports: [PrismaModule, AuthModule, UserModule],
    controllers: [SetupController],
    providers: [SetupService],
})
export class SetupModule { }
