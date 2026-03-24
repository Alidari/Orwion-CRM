import { Module } from '@nestjs/common';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';
import { randomUUID } from 'crypto';

const isProduction = process.env.NODE_ENV === 'production';

@Module({
  imports: [
    PinoLoggerModule.forRoot({
      pinoHttp: {
        // Log seviyesi
        level: isProduction ? 'info' : 'debug',

        // Hassas bilgileri gizle (redact)
        redact: {
          paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'req.body.password',
            'req.body.token',
            'req.body.refreshToken',
          ],
          censor: '***REDACTED***',
        },

        // Request ID oluştur
        genReqId: (req: any) => req.id || randomUUID(),

        // Logda gösterilecek custom alanlar (userId, companyId)
        customProps: (req: any) => ({
          userId: req.user?.sub || undefined,
          companyId: req.user?.companyId || undefined,
        }),

        // Swagger, health-check ve favicon loglamayı atla
        autoLogging: {
          ignore: (req: any) =>
            req.url?.startsWith('/docs') ||
            req.url?.startsWith('/api/docs') ||
            req.url === '/api/health' ||
            req.url?.includes('favicon'),
        },

        // Transport: dev ortamda pino-pretty + dosya, prod'da düz JSON
        transport: isProduction
          ? undefined
          : {
              targets: [
                {
                  target: 'pino-pretty',
                  options: {
                    colorize: true,
                    singleLine: false,
                    translateTime: 'SYS:HH:MM:ss',
                    ignore: 'pid,hostname',
                  },
                  level: 'debug',
                },
                {
                  target: 'pino/file',
                  options: { destination: './logs/app.log', mkdir: true },
                  level: 'debug',
                },
              ],
            },
      },
    }),
  ],
})
export class LoggerModule {}
