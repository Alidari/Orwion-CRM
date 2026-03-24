// Sentry SDK — NestJS uygulaması başlamadan ÖNCE yüklenmelidir.
// main.ts'in en üstünde import edilir: import './instrument';

import * as Sentry from '@sentry/nestjs';

const dsn = process.env.SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || 'development',

    // Performans izleme: prod'da %20, dev'de %100
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1.0,

    // Hassas veriyi Sentry'ye göndermemek için filtre
    beforeSend(event) {
      if (event.request?.headers) {
        delete event.request.headers['authorization'];
        delete event.request.headers['cookie'];
      }
      return event;
    },
  });

  console.log(`[Sentry] ✅ Initialized (env: ${process.env.SENTRY_ENVIRONMENT || 'development'})`);
} else {
  console.log('[Sentry] ⚠️  SENTRY_DSN tanımlı değil — hata izleme devre dışı.');
}
