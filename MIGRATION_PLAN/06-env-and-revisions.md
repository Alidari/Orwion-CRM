# Ortam Değişkenleri, Faz Durumu Tablosu & Revizyonlar (13A, 13B)

---

---

## Ortam Değişkenleri

### Backend `.env`
```env
# Database
DATABASE_URL="postgresql://orwion:password@localhost:5432/orwion_crm?schema=public"

# JWT
JWT_SECRET="orwion-super-secret-key-2024"
JWT_EXPIRATION="24h"

# Server
PORT=3001
CORS_ORIGINS="http://localhost:3000"

# Twilio (Sandbox)
TWILIO_ACCOUNT_SID=xxx
TWILIO_AUTH_TOKEN=xxx
TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886

# Meta WhatsApp Cloud API
META_WHATSAPP_TOKEN=xxx
META_PHONE_NUMBER_ID=xxx
META_WEBHOOK_VERIFY_TOKEN=orwion_crm_webhook_2024
META_API_VERSION=v18.0
USE_META_API=false

# Google Places
GOOGLE_PLACES_API_KEY=xxx
GOOGLE_PLACE_ID=xxx

# AI/LLM
EMERGENT_LLM_KEY=xxx

# Hotel
HOTEL_NAME="Orwion Otel"
```

### Frontend `.env`
```env
VITE_API_URL=http://localhost:3001/api
```

---

## Riskler & Dikkat Edilecekler

| # | Risk | Etki | Önlem |
|---|------|------|-------|
| 1 | **snake_case → camelCase** geçişi | Frontend'de tüm field isimleri değişmeli | Faz 9'da sistematik find/replace |
| 2 | **TypeScript Hataları** | Derleme hataları ve "any" kullanımı | Kademeli geçiş, kritik tiplerin öncelendirilmesi |
| 3 | **Vite Yapılandırması** | Build veya Alias hataları | `vite.config.ts`'de path resolver ayarı |
| 4 | **Veri kaybı** migration sırasında | Kritik | Migration öncesi MongoDB backup al |
| 5 | **Emergent LLM** NestJS'te çalışmayabilir | Çeviri servisi etkilenir | Alternatif: OpenAI SDK veya doğrudan HTTP call |
| 6 | **bcrypt hash uyumu** | Eski şifreler çalışmayabilir | Test: Python bcrypt → Node bcrypt uyumlu (genelde uyumlu) |
| 7 | **Dosya upload path** değişikliği | Eski dosyalar erişilemez olabilir | Upload klasörünü taşı veya symlink oluştur |
| 8 | **WhatsApp webhook** URL değişikliği | Meta webhook'u yeni URL'e yönlendirilmeli | Meta Developer Console'da güncelle |
| 9 | **PostgreSQL kurulumu** | Local geliştirme ortamında gerekli | Docker ile PostgreSQL çalıştır veya local yükle |
| 10 | **Downtime** geçiş sırasında | Kullanıcılar etkilenir | Paralel çalıştırma ile sıfır kesinti |

### Önerilen Geçiş Stratejisi
```
1. Yeni backend'i geliştir (eski çalışmaya devam ederken)
2. Veri migrasyonu yap (test ortamında)
3. Frontend'i yeni backend'e yönlendir
4. Smoke test yap
5. Eski backend'i kapat
6. MongoDB'yi arşivle
```

---

### Kritik Notlar
- [ ] **Tema Uyumluluğu:** Yeni geliştirilen her modül, gelecekteki "Karanlık Mod" desteği için `dark:` sınıfları kullanılarak veya CSS değişkenlerine duyarlı olarak tasarlanmalı (Rework gereksinimini azaltmak için).

## ✅ Faz Durumu Takibi

| Faz | Açıklama | Durum | Tarih |
|:---:|----------|:-----:|-------|
| 0 | Proje Kurulumu (Backend) | ✅ Tamamlandı | 2026-02-11 |
| 0.5 | Frontend Modernizasyonu | ✅ Tamamlandı | 2026-02-11 |
| 1 | Veritabanı Şeması | ✅ Tamamlandı | 2026-02-11 |
| 2 | Auth Modülü | ✅ Tamamlandı | 2026-02-11 |
| 3 | Temel CRUD | ✅ Tamamlandı | 2026-02-12 |
| 4 | İş Mantığı | ✅ Tamamlandı | 2026-02-12 |
| 5 | Otel CRM | ✅ Tamamlandı | 2026-02-13 |
| 6 | Otel Operasyon | ✅ Tamamlandı | 2026-02-14 |
| 7 | Dashboard & Upload | ✅ Tamamlandı | 2026-02-15 |
| 8 | Veri Migrasyonu (Demo) | ✅ Tamamlandı | 2026-02-15 |
| 9 | API Entegrasyonu & Sync | ✅ Tamamlandı | 2026-02-15 |
| 10 | Test & Deploy | ✅ Tamamlandı | 2026-02-15 |
| 11 | Twilio Gelişmiş (WhatsApp Tam Entegrasyon) | ✅ Tamamlandı | 2026-03-07 |
| 12 | PWA Entegrasyonu | ✅ Tamamlandı | 2026-02-14 |
| 13 | Multi-Tenancy | ✅ Tamamlandı | 2026-02-15 |
| 13A | Yetkilendirme Revizyonu | ✅ Tamamlandı | 2026-02-17 |
| 13B | Restoran/Menü Veri Fix | 🔧 Devam Ediyor | 2026-02-17 |
| 14 | Misafir Portalı | ⬜ Bekliyor | — |
| 15 | Anketler Modülü | ✅ Tamamlandı | 2026-02-17 |
| 16 | Kurulum Sihirbazı | ✅ Tamamlandı | 2026-03-02 |
| 17 | Ayarlar Modülü | ✅ Kısmen Tamamlandı (Devam Edecek) | 2026-03-02 |
| 18 | Görsel & Tema | ⬜ Bekliyor | — |
| 19 | Audit Log (İşlem Geçmişi) | ✅ Tamamlandı | 2026-03-07 |
| 20 | Loglama & Monitoring | ⏳ Sırada | — |
| 21 | Arka Plan İşleri (BullMQ) | ✅ Tamamlandı | 2026-03-05 |
| 22 | Redis Caching | ⏳ Sırada | — |
| 23 | Güvenlik Sıkilaştırma | ⏳ Sırada | — |
| 24 | Demo Hesap & Sandbox Sistemi | ⏳ Sırada | — |

---

## Faz 13A — Yetkilendirme Sistemi Revizyonu (Authorization Overhaul)

> **Amaç:** `admin` rolünü `super_admin` (sistem yöneticisi) ve `admin` (otel yöneticisi) olarak ayırarak, her otel yöneticisinin yalnızca kendi oteline ait verileri görmesini sağlamak.
> **Tamamlanma Tarihi:** 2026-02-17

### 13A.1 — Rol Hiyerarşisi
- [x] `super_admin` rolü eklendi — tüm otelleri yönetir, otel seçici kullanır
- [x] `admin` rolü — sadece kendi otelinin verilerini görür, otel seçici gizli
- [x] `RolesGuard` güncellendi — `super_admin` tüm `@Roles()` kontrollerini otomatik geçer

### 13A.2 — Backend Güvenlik
- [x] `TenantInterceptor` güncellendi — sadece `super_admin` `x-company-id` header'ı ile otel değiştirebilir
- [x] `TenantHelper` güncellendi — `admin` her zaman kendi `companyId`'si ile filtrelenir
- [x] `AuthService` JWT payload'a `companyId` eklendi

### 13A.3 — Frontend
- [x] `AuthContext.jsx` — `isSuperAdmin` eklendi, `isAdmin` = admin || super_admin
- [x] `Layout.jsx` — Otel seçici sadece `super_admin` görebilir

### Kabul Kriteri
- [x] `admin` kullanıcısı `x-company-id` header'ı gönderse bile yok sayılır
- [x] `admin` sadece kendi otelinin verilerini görebilir
- [x] `super_admin` tüm otellere erişebilir ve otel seçici kullanabilir

---

## Faz 13B — Restoran/Menü Multi-Tenancy & Veri Uyumluluğu

> **Amaç:** Restoran ve menü modülünün `TenantHelper` ile multi-tenancy'e uyumlu hale getirilmesi, snake_case → camelCase dönüşümünün tamamlanması ve frontend-backend veri uyumluluğunun sağlanması.
> **Başlangıç Tarihi:** 2026-02-17

### Tespit Edilen Sorunlar
| Sorun | Dosya | Açıklama |
|-------|-------|----------|
| Manuel rol kontrolü | `menu.service.ts` | `user.role !== 'admin'` kullanılıyordu → `super_admin` çalışmıyordu |
| snake_case response | `menu.service.ts` | `menu_items`, `item_count` döndürülüyordu |
| Yanlış companyId | `menu.service.ts` | `createItem` `user.companyId` kullanıyordu, `effectiveCompanyId` değil |
| Çift API prefix | `menu.controller.ts` | `@Controller('api')` + global prefix = `/api/api/restaurants` |
| Frontend snake_case | `GuestReservations.jsx` | `guest_name`, `room_number`, `guests_count` gönderip/okuyordu |
| DTO zorunlu alan | `menu.dto.ts` | `restaurantId` zorunluydu ama controller URL'den set ediyordu |

### 13B.1 — Backend Düzeltmeleri
- [x] `MenuService` — `user.role !== 'admin'` → `TenantHelper.applyCompanyFilter` geçişi yapıldı
- [x] `MenuService` — Response'larda `menu_items` → `menuItems`, `item_count` → `itemCount`
- [x] `MenuService` — `createItem`'da `user.companyId` → `user.effectiveCompanyId || user.companyId`
- [x] `MenuController` — `@Controller('api')` → `@Controller('restaurants')` (çift prefix düzeltildi)
- [x] `CreateMenuItemDto` — `restaurantId` zorunlu → opsiyonel (`@IsOptional`) yapıldı

### 13B.2 — Frontend Düzeltmeleri
- [x] `GuestReservations.jsx` — Form data: `guest_name` → `guestName`, `room_number` → `roomNumber`, `guests_count` → `guestsCount`
- [x] `GuestReservations.jsx` — Veri okuma: `reservation.guest_name` → `reservation.guestName` vb.
- [x] `GuestReservations.jsx` — Menü response: `data.menu_items` → `data.menuItems`, `data.item_count` → `data.itemCount`
- [x] `GuestReservations.jsx` — Menü item alanları: `item.image_url` → `item.imageUrl`
- [x] `GuestReservations.jsx` — Menü POST'tan gereksiz `restaurant_id` kaldırıldı

### 13B.3 — Doğrulama (Bekliyor)
- [x] `GET /api/restaurants` — camelCase response (`menuItems`, `itemCount`) doğrulandı
- [x] `POST /api/guest/reservations` — camelCase fields (`guestName`, `roomNumber`) doğrulandı
- [x] `POST /api/restaurants/:id/menu` — menü öğesi ekleme test edildi (backend e2e eklendi)
- [x] Frontend tam entegrasyon testi

### Kabul Kriteri
- [x] Restoran listesi camelCase döndürüyor (`menuItems`, `itemCount`)
- [x] Rezervasyon CRUD camelCase kullanıyor (`guestName`, `roomNumber`, `guestsCount`)
- [x] Menü öğesi ekleme backend restart sonrası çalışıyor
- [x] Admin kullanıcı sadece kendi otelinin restoran/menü verilerini görebilir

---