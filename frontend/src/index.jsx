import React from "react";
import ReactDOM from "react-dom/client";
import "@/index.css";
import App from "@/App";

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { registerSW } from 'virtual:pwa-register';
import * as Sentry from '@sentry/react';

// ─── Sentry: Frontend Hata İzleme ───
const sentryDsn = import.meta.env.VITE_SENTRY_DSN;
if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || 'development',
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({ maskAllText: false, blockAllMedia: false }),
    ],
    tracesSampleRate: import.meta.env.PROD ? 0.2 : 1.0,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
  });
  console.log('[Sentry] ✅ Frontend hata izleme aktif');
}

// Register PWA Service Worker
const updateSW = registerSW({
  onNeedRefresh() {
    if (confirm('Yeni bir versiyon mevcut. Güncellemek ister misiniz?')) {
      updateSW(true);
    }
  },
  onOfflineReady() {
    console.log('Uygulama çevrimdışı kullanım için hazır.');
  },
});

const queryClient = new QueryClient();

// ─── Sentry Error Fallback ───
const SentryFallback = ({ error }) => (
  <div style={{ padding: '2rem', textAlign: 'center' }}>
    <h2>Bir hata oluştu</h2>
    <p style={{ color: '#888' }}>{error?.message || 'Beklenmeyen bir sorun yaşandı.'}</p>
    <button onClick={() => window.location.reload()} style={{ marginTop: '1rem', padding: '0.5rem 1rem', cursor: 'pointer' }}>
      Sayfayı Yenile
    </button>
  </div>
);

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <Sentry.ErrorBoundary fallback={SentryFallback}>
      <QueryClientProvider client={queryClient}>
        <App />
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </Sentry.ErrorBoundary>
  </React.StrictMode>,
);

