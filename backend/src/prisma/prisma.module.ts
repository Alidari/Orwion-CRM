import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { ClsService } from 'nestjs-cls';

@Global()
@Module({
  providers: [
    {
      provide: PrismaService,
      useFactory: (cls: ClsService) => {
        const prisma = new PrismaService();
        prisma.setCls(cls);
        return prisma;
      },
      inject: [ClsService],
    },
  ],
  exports: [PrismaService],
})
export class PrismaModule { }
