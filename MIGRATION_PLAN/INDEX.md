# 🗂️ Migration Planı — Ana Dizin

> **Mevcut Stack:** NestJS + PostgreSQL + Prisma + Vite + React  
> **Güncel Durum:** %100 Tamamlandı (Core) · Yol Haritası devam ediyor  
> **Son Güncelleme:** 2026-03-24 (23:08)

Bu klasör, tek büyük `MIGRATION_PLAN.md` dosyasının **modüler** ve **yönetilebilir** hale getirilmiş versiyonudur.

---

## 📋 Genel İlerleme Tablosu

| Faz | Konu | Durum | Tarih |
|-----|------|--------|-------|
| 0-3 | Core Backend (NestJS + Prisma + Auth + CRUD) | ✅ Tamamlandı | 2026-02-12 |
| 4-7 | İş Mantığı, CRM, Operasyon, Dashboard | ✅ Tamamlandı | 2026-02-13 |
| 8-10 | Veri Migrasyonu, API Entegrasyonu, Deploy | ✅ Tamamlandı | 2026-02-15 |
| 11 | WhatsApp & Twilio Tam Entegrasyon (Outbound + Status + Inbound) | ✅ Tamamlandı | 2026-03-07 |
| 11-devam | WhatsApp Webhook Test + AI Inbound İşleme (Gemini) | ✅ Tamamlandı | 2026-03-11 |
| 11K | WhatsApp Sohbet Ekranı İyileştirmeleri (Tik, Real-time, UX) | ✅ Tamamlandı | 2026-03-13 |
| 12 | PWA (Progressive Web App) | ✅ Tamamlandı | 2026-02-14 |
| 13 / 13A / 13B | Multi-Tenancy & Yetkilendirme Revizyonu | ✅ Tamamlandı | 2026-02-17 |
| 14 | Misafir Portalı | ✅ Tamamlandı | 2026-02-17 |
| 15 | Anketler Modülü | ✅ Tamamlandı | 2026-02-17 |
| 16 | Kurulum Sihirbazı (Setup Wizard) | ✅ Tamamlandı | 2026-03-02 |
| 17 | Ayarlar Modülü | ✅ Kısmen Tamamlandı | 2026-03-02 |
| 18 | Raporlar & Görsel İyileştirmeler | ✅ Tamamlandı | 2026-03-08 |
| 19 | Audit Log (İşlem Geçmişi) | ✅ Tamamlandı | 2026-03-07 |
| 20 | Loglama & Monitoring (Pino + Sentry) | ✅ Tamamlandı | 2026-03-20 |
| 21 | Arka Plan İşleri (BullMQ) | ✅ Tamamlandı | 2026-03-05 |
| 22 | Redis Caching | ⏳ Sırada | — |
| 23 | Güvenlik Sıkılaştırma & Rate Limiting | ✅ Tamamlandı | 2026-03-07 |
| 24 | Demo Hesap & Sandbox Sistemi | ✅ Tamamlandı | 2026-03-08 |
| 25 | Teklif PDF Çıktısı & Raporlama | ✅ Tamamlandı | 2026-03-07 |
| 26 | Gerçek Zamanlı Bildirim (WebSocket) | ✅ Tamamlandı | 2026-03-08 |
| 27 | Misafir Yorum Entegrasyonları (Google & TA) | ⏳ Sırada | — |
| 28 | Merkezi E-posta Servisi & Otomasyon | ⏳ Sırada | — |
| 29 | Elektra PMS/CRM Entegrasyonu | ⏳ Sırada | — |
| 30 | CRM UX İyileştirmeleri & Raporlar Düzeltme | ✅ Tamamlandı | 2026-03-14 |
| 31 | Dijital İmza (Servis Formları) | ⏳ Sırada | — |
| 32 | Veri Dışa Aktarma (Excel & CSV Export) | ⏳ Sırada | — |
| 33 | Servis Formu & Teklif PDF Çıktıları | ⏳ Sırada | — |
| 34 | Push Bildirimler (Browser Notification API) | ⏳ Sırada | — |
| 35 | Barkod / QR Kod Okuma (Varlık Yönetimi) | ⏳ Sırada | — |
| 36 | Sözleşme Yönetimi Modülü | ⏳ Sırada | — |
| 37 | Siber Güvenlik Skorlaması Dashboard'u | ⏳ Sırada | — |
| 38 | Teknisyen Konum Doğrulama (GPS) | ⏳ Sırada | — |
| 39 | WhatsApp Workflow Builder & Otomasyon | 🚧 Devam Ediyor | 2026-03-22 |
| 40 | Dinamik Departman/Bar Yönetimi & Otel Wizard | ✅ Tamamlandı | 2026-03-22 |
| 41 | Guest & Reservation Model Refactoring | ✅ Tamamlandı | 2026-03-24 |
| 42 | Header & Hotel Picker Modernizasyonu | ✅ Tamamlandı | 2026-03-24 |
| 43 | CRM Talepler — Kanban Board Görünümü | ⏳ Planlandı | — |
| 44 | Kullanım Kılavuzu & Bilgi Bankası | ⏳ Planlandı | — |
| 45 | E2E Test Altyapısı & CI/CD Pipeline | ✅ Tamamlandı | 2026-04-03 |

---

## 📁 Modül Dosyaları

| Dosya | Kapsam | Durum |
|-------|--------|-------|
| [01-core-migration.md](./01-core-migration.md) | Faz 0-10: Core Backend & Frontend Migration | ✅ Tamamlandı |
| [02-whatsapp-twilio.md](./02-whatsapp-twilio.md) | Faz 11: WhatsApp / Twilio Entegrasyonu | ✅ Tamamlandı |
| [11-whatsapp-ai-inbound.md](./11-whatsapp-ai-inbound.md) | Faz 11 Devam: Webhook Test + AI Inbound İşleme | ✅ Tamamlandı |
| [11K-whatsapp-chat-improvements.md](./11K-whatsapp-chat-improvements.md) | Faz 11K: Sohbet Tik/Real-time/UX İyileştirmeleri | 🚧 Planlandı |
| [03-platform-modules.md](./03-platform-modules.md) | Faz 12-14: PWA, Multi-Tenancy, Misafir Portalı | ✅ Tamamlandı |
| [04-features.md](./04-features.md) | Faz 15-17: Anketler, Setup Wizard, Ayarlar | ✅ Tamamlandı |
| [05-reports-theme.md](./05-reports-theme.md) | Faz 18: Raporlar & Görsel İyileştirmeler | ⏳ Bekliyor |
| [06-env-and-revisions.md](./06-env-and-revisions.md) | Ortam Değişkenleri · Revizyon Fazları (13A, 13B) | Referans |
| [07-audit-log.md](./07-audit-log.md) | Faz 19: Audit Log (İşlem Geçmişi) | ✅ Tamamlandı |
| [08-future-roadmap.md](./08-future-roadmap.md) | Faz 20-30: Yol Haritası (Loglama, Cache, Güvenlik, Demo, Bildirim, Entegrasyonlar) | ⏳ Planlandı |
| [09-prd-backlog.md](./09-prd-backlog.md) | Faz 31-39: PRD Backlog & Workflow (İmza, Export, Push, Barkod, Otomasyon) | ⏳ Planlandı |
| [30-crm-ux-reports.md](./30-crm-ux-reports.md) | Faz 30: CRM UX İyileştirmeleri & Raporlar | ✅ Tamamlandı |
| [40-dynamic-departments-wizard.md](./40-dynamic-departments-wizard.md) | Faz 40: Dinamik Departman/Bar & Otel Wizard | ✅ Tamamlandı |
| [41-guest-reservation-refactoring.md](./41-guest-reservation-refactoring.md) | Faz 41: Guest & Reservation Model Refactoring | ✅ Tamamlandı |
| [42-header-hotel-picker-modernization.md](./42-header-hotel-picker-modernization.md) | Faz 42: Header & Hotel Picker Modernizasyonu | ✅ Tamamlandı |
| [43-crm-kanban-board.md](./43-crm-kanban-board.md) | Faz 43: CRM Talepler — Kanban Board Görünümü | ⏳ Planlandı |
| [44-user-manual-guide.md](./44-user-manual-guide.md) | Faz 44: Kullanım Kılavuzu & Bilgi Bankası | ⏳ Planlandı |
| [45-e2e-testing-ci.md](./45-e2e-testing-ci.md) | Faz 45: E2E Test Altyapısı & CI/CD Pipeline | ✅ Tamamlandı |

---

## 🏗️ Mimari Özet

```
backend/
├── src/
│   ├── auth/           ✅ JWT + Rol bazlı yetkilendirme
│   ├── prisma/         ✅ Audit middleware + CLS context
│   ├── common/         ✅ TenantInterceptor, TenantHelper, DataMapper
│   ├── audit-log/      ✅ İşlem geçmişi modülü
│   ├── integrations/
│   │   └── whatsapp/   ✅ Twilio, Socket.io Gateway, Template Engine
│   ├── departments/     ✅ Şirket bazlı departman yönetimi
│   └── [modüller]/     ✅ crm, tickets, assets, inventory, surveys, ...

frontend/
├── src/
│   ├── pages/          ✅ AuditLogs, CRM, Settings, ...
│   ├── components/     ✅ Shadcn UI bileşenleri
│   └── lib/api.js      ✅ Tüm API çağrıları
```

## 🔑 Kurallar

- Yeni Prisma modeli eklendiğinde → `ENTITY_LABELS` map'i güncelle (`prisma.service.ts` + `AuditLogs.jsx`)
- `SKIP_MODELS` listesi: `auditLog`, `whatsappMessage`, `whatsappConversation`, `notification`
- Her faz değişikliğinde bu `INDEX.md` durumu güncellenmeli
- Detay için ilgili modül dosyasına bak

---

> **Not:** Eski `MIGRATION_PLAN.md` dosyası `MIGRATION_PLAN.md.archive` olarak korunmaktadır.

---

## 🐛 Bilinen Hatalar (Bug Backlog)

| # | Hata | İlgili Faz | Not |
|---|------|-----------|-----|
| 1 | **Frontend PDF çıktısı çalışmıyor** | Faz 25A | ✅ Çözüldü (Şirket logosu ve WebP desteği dahil) |
| 2 | **Telefon numarası çift ++ gösterimi** | Faz 30 | ✅ Çözüldü (4 frontend dosya) |
| 3 | **Raporlarda negatif çözüm süresi** | Faz 30 | ✅ Çözüldü (Math.max clamp + dept normalization) |
| 4 | **Çözüm süresi dağılımı boş gözüküyor** | Faz 30 | ✅ Çözüldü (GuestRequest resolved dahil edildi) |
