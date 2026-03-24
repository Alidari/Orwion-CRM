// Sentry SDK MUST be imported before everything else
import './instrument';

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // bodyParser'ı devre dışı bırak — aşağıda manuel olarak ekliyoruz
    // Twilio imza doğrulaması için raw body'nin bozulmadan kalması gerekiyor
    bodyParser: false,
    // Pino loglarının NestJS bootstrap sırasında da yakalanması için
    bufferLogs: true,
  });

  // Pino'yu global logger olarak ayarla
  app.useLogger(app.get(Logger));

  // ─── Güvenlik: HTTP Başlıkları (XSS, Clickjacking, MIME Sniffing koruması) ───
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  }));

  // Set global prefix for all routes
  app.setGlobalPrefix('api');

  // Global Exception Filter
  app.useGlobalFilters(new HttpExceptionFilter());

  // Enable CORS with detailed options
  app.enableCors({
    origin: process.env.CORS_ORIGINS?.split(',') || true,
    credentials: true,
  });

  // ─── Güvenlik: Body Size Limiti (DDoS / Large Payload koruması) ───
  // Express'in json/urlencoded middleware'ini doğrudan NestJS HTTP adapter'ı üzerinden sınırla
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.use(require('express').json({ limit: '2mb' }));
  expressApp.use(require('express').urlencoded({ extended: true, limit: '2mb' }));

  // Validation
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // Swagger Documentation Setup
  const config = new DocumentBuilder()
    .setTitle('Orwion CRM API')
    .setDescription('The Orwion CRM API description')
    .setVersion('2.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  const port = process.env.PORT || 3001;
  await app.listen(port);

  const logger = app.get(Logger);
  logger.log(`🚀 Application is running on: http://localhost:${port}`);
  logger.log(`📚 Swagger documentation: http://localhost:${port}/docs`);
}
bootstrap();

