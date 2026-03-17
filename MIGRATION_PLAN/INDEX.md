# 🗂️ Migration Planı — Ana Dizin

> **Mevcut Stack:** NestJS + PostgreSQL + Prisma + Vite + React  
> **Güncel Durum:** %100 Tamamlandı (Core) · Yol Haritası devam ediyor  
> **Son Güncelleme:** 2026-03-08 (16:30)

Bu klasör, tek büyük `MIGRATION_PLAN.md` dosyasının **modüler** ve **yönetilebilir** hale getirilmiş versiyonudur.

---

## 📋 Genel İlerleme Tablosu

| Faz | Konu | Durum | Tarih |
|-----|------|--------|-------|
| 0-3 | Core Backend (NestJS + Prisma + Auth + CRUD) | ✅ Tamamlandı | 2026-02-12 |
| 4-7 | İş Mantığı, CRM, Operasyon, Dashboard | ✅ Tamamlandı | 2026-02-13 |
| 8-10 | Veri Migrasyonu, API Entegrasyonu, Deploy | ✅ Tamamlandı | 2026-02-15 |
| 11 | WhatsApp & Twilio Tam Entegrasyon | ✅ Tamamlandı | 2026-03-07 |
| 12 | PWA (Progressive Web App) | ✅ Tamamlandı | 2026-02-14 |
| 13 / 13A / 13B | Multi-Tenancy & Yetkilendirme Revizyonu | ✅ Tamamlandı | 2026-02-17 |
| 14 | Misafir Portalı | ⚠️ Tablo: Bekliyor (İçerik: Tamamlandı) | — |
| 15 | Anketler Modülü | ✅ Tamamlandı | 2026-02-17 |
| 16 | Kurulum Sihirbazı (Setup Wizard) | ✅ Tamamlandı | 2026-03-02 |
| 17 | Ayarlar Modülü | ✅ Kısmen Tamamlandı | 2026-03-02 |
| 18 | Raporlar & Görsel İyileştirmeler | ✅ Tamamlandı | 2026-03-08 |
| 19 | Audit Log (İşlem Geçmişi) | ✅ Tamamlandı | 2026-03-07 |
| 20 | Loglama & Monitoring (Pino + Sentry) | ⏳ Sırada | — |
| 21 | Arka Plan İşleri (BullMQ) | ✅ Tamamlandı | 2026-03-05 |
| 22 | Redis Caching | ⏳ Sırada | — |
| 23 | Güvenlik Sıkılaştırma & Rate Limiting | ✅ Tamamlandı | 2026-03-07 |
| 24 | Demo Hesap & Sandbox Sistemi | ✅ Tamamlandı | 2026-03-08 |
| 25 | Teklif PDF Çıktısı & Raporlama | ✅ Tamamlandı | 2026-03-07 |
| 26 | Gerçek Zamanlı Bildirim (WebSocket) | ✅ Tamamlandı | 2026-03-08 |
| 27 | Misafir Yorum Entegrasyonları (Google & TA) | ⏳ Sırada | — |
| 28 | Merkezi E-posta Servisi & Otomasyon | ⏳ Sırada | — |
| 29 | Elektra PMS/CRM Entegrasyonu | ⏳ Sırada | — |

---

## 📁 Modül Dosyaları

| Dosya | Kapsam | Durum |
|-------|--------|-------|
| [01-core-migration.md](./01-core-migration.md) | Faz 0-10: Core Backend & Frontend Migration | ✅ Tamamlandı |
| [02-whatsapp-twilio.md](./02-whatsapp-twilio.md) | Faz 11: WhatsApp / Twilio Entegrasyonu | ✅ Tamamlandı |
| [03-platform-modules.md](./03-platform-modules.md) | Faz 12-14: PWA, Multi-Tenancy, Misafir Portalı | ✅ Tamamlandı |
| [04-features.md](./04-features.md) | Faz 15-17: Anketler, Setup Wizard, Ayarlar | ✅ Tamamlandı |
| [05-reports-theme.md](./05-reports-theme.md) | Faz 18: Raporlar & Görsel İyileştirmeler | ⏳ Bekliyor |
| [06-env-and-revisions.md](./06-env-and-revisions.md) | Ortam Değişkenleri · Revizyon Fazları (13A, 13B) | Referans |
| [07-audit-log.md](./07-audit-log.md) | Faz 19: Audit Log (İşlem Geçmişi) | ✅ Tamamlandı |
| [08-future-roadmap.md](./08-future-roadmap.md) | Faz 20-24: Yol Haritası (Loglama, Cache, Güvenlik, Demo) | ⏳ Planlandı |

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
