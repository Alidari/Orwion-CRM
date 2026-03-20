import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UserModule } from '../user/user.module';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';
import { JwtStrategy } from './strategies/jwt.strategy';
import { GuestAuthService } from './guest-auth.service';
import { GuestJwtStrategy } from './strategies/guest-jwt.strategy';
import { GuestAuthController } from './guest-auth.controller';
import { GuestInfoController } from './guest-info.controller';

@Module({
  imports: [
    UserModule,
    PrismaModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || 'secret',
        signOptions: { expiresIn: '24h' },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [AuthService, JwtStrategy, GuestAuthService, GuestJwtStrategy],
  controllers: [AuthController, GuestAuthController, GuestInfoController],
  exports: [AuthService, GuestAuthService],
})
export class AuthModule { }
