import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';

/**
 * Creates and initialises a full NestJS E2E test app.
 * Call once in `beforeAll` and close in `afterAll`.
 */
export async function createTestApp(): Promise<{
    app: INestApplication;
    prisma: PrismaService;
}> {
    const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
    }).compile();

    const app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            transform: true,
        }),
    );
    await app.init();

    const prisma = app.get<PrismaService>(PrismaService);
    return { app, prisma };
}
