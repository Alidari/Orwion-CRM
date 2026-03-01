# 🔄 Migration Planı: Python FastAPI + MongoDB → NestJS + PostgreSQL + Prisma
# 🔄 Frontend Modernizasyonu: React (CRA+JS) → Vite + React + TypeScript

> **Tarih:** 2026-02-15  
> **Mevcut Stack:** NestJS + PostgreSQL + Prisma + Vite + React
> **Güncel Durum:** %98 Tamamlandı (123/125 adım)
> **Son Güncelleme:** 2026-02-17 — Faz 13B (Restoran/Menü Multi-Tenancy & Veri Uyumluluğu) devam ediyor

---

### Son Durum Özeti (Faz 16 dahil başarıyla tamamlandı. Sistemin temel taşınma süreci bitti, güvenlik kısıtlamaları ve ilk kurulum sihirbazı eklendi, Multi-Tenancy (Otel izolasyonu) tüm sisteme yayıldı, Misafir Portalı ve Anketler canlıya alındı.

1.  **Backend (Tamamlananlar):**
    *   **Anketler (Faz 15):** `Survey`, `SurveyResponse` modelleri, admin API ve misafir yanıtlama entegrasyonu tamamlandı. E2E testleri eklendi.
    *   **Misafir Portalı (Faz 14):** Oda No + Soyisim ile giriş, JWT (guest rolü), veri izolasyonu (sadece kendi taleplerini görme) ve E2E testleri tamamlandı.
    *   **Veri Seeding (Faz 8):** MongoDB erişim kısıtları nedeniyle demo veri stratejisine geçildi. Tüm CRM modülleri için gerçekçi Türkçe veriler (`seed-demo-data.ts`) PostgreSQL'e aktarıldı.
    *   **Data Mapper:** CamelCase → SnakeCase uyumluluğu için merkezi bir eşleme katmanı (`DataMapper.mapToFrontend`) eklendi.
2.  **Frontend (Üst Üste Binenler):**
    *   **Anketler (Faz 15):** Admin panel (`CRMSurveys`) ve Misafir sayfası (`GuestPortalSurvey`) geliştirildi.
    *   **Misafir Arayüzü (Faz 14):** Login, Dashboard, Yeni Talep ve Talep Listesi sayfaları eklendi ve `GuestRoute` ile korumaya alındı.
    *   **CamelCase Refactor (Faz 9):** `CRMDepartment`, `ServiceForms`, `Notifications`, `ProposalForm`, `Users` sayfaları backend'in yeni standartlarına (camelCase) refactor edildi.
    *   **Notifications Popover:** Bildirim sistemi daha interaktif hale getirildi (Header Popover eklendi).
    *   **Fixes:** Tarih formatlarındaki "Invalid Date" hataları giderildi.

### Sonraki Aşama Analizi ve Yol Haritası

**1. Üretim Hazırlığı & Test (Faz 10):**
*   **Analiz:** Uygulamanın kararlılığını ölçmek için E2E testlerin yazılması ve hata yakalama (Exception Filter) mekanizmalarının son hali verilmesi gerekiyor.
*   **Adım:** Prisma P2002 (Unique Constraint) gibi hataların kullanıcı dostu mesajlara dönüştürülmesi ve `Dockerfile/Docker-compose` ile production deployment hazırlığı.

**2. Gelişmiş Özellikler (Faz 11, 13, 14):**
*   **Multi-Tenancy:** Farklı otellerin kendi verilerini görmesi için izolasyon katmanı.
*   **Misafir Portalı:** Oda no + Soyisim ile giriş yapabilen misafir arayüzü.

---

## 📋 İçindekiler

- [Faz 0 — Proje Kurulumu (Backend)](#faz-0--proje-kurulumu-backend)
- [Faz 0.5 — Frontend Modernizasyonu (Vite + TS)](#faz-05--frontend-modernizasyonu-vite--ts)
- [Faz 1 — Veritabanı Şeması (Prisma)](#faz-1--veritabanı-şeması-prisma)
- [Faz 2 — Auth Modülü](#faz-2--auth-modülü)
- [Faz 3 — Temel CRUD Modülleri](#faz-3--temel-crud-modülleri)
- [Faz 4 — İş Mantığı Modülleri](#faz-4--iş-mantığı-modülleri)
- [Faz 5 — Otel CRM Modülleri](#faz-5--otel-crm-modülleri)
- [Faz 6 — Otel Operasyon Modülleri](#faz-6--otel-operasyon-modülleri)
- [Faz 7 — Dashboard, Dosya Yükleme & Ortak Servisler](#faz-7--dashboard-dosya-yükleme--ortak-servisler)
- [Faz 8 — Veri Migrasyonu (MongoDB → PostgreSQL)](#faz-8--veri-migrasyonu-mongodb--postgresql)
- [Faz 9 — API Entegrasyonu & Tip Güvenliği](#faz-9--api-entegrasyonu--tip-güvenliği)
- [Faz 10 — Test, Polish & Deploy](#faz-10--test-polish--deploy)
- [Faz 12 — PWA (Progressive Web App) Entegrasyonu](#faz-12--pwa-progressive-web-app-entegrasyonu)
- [Faz 13 — Multi-Tenancy & Veri İzolasyonu](#faz-13--multi-tenancy--veri-izolasyonu)
- [Faz 14 — Misafir Portalı & Otantikasyonu (Yeni)](#faz-14--misafir-portalı--otantikasyonu-yeni)
- [Hedef Dosya Yapısı](#hedef-dosya-yapısı)
- [Ortam Değişkenleri](#ortam-değişkenleri)
- [Riskler & Dikkat Edilecekler](#riskler--dikkat-edilecekler)

---

## Faz 0 — Proje Kurulumu (Backend)

> **Amaç:** NestJS projesini oluştur, Prisma'yı kur, PostgreSQL bağlantısını yap.  
> **Tahmini Süre:** ~2 saat

### Yapılacaklar

- [x] **0.1** — `backend/` klasörünü `backend-python/` olarak yeniden adlandır (yedek)
- [x] **0.2** — Yeni NestJS projesi oluştur:
  ```bash
  npx -y @nestjs/cli new backend --package-manager yarn --language typescript
  ```
- [x] **0.3** — Gerekli NestJS paketlerini yükle:
  ```bash
  # Çoğu yüklendi: auth, prisma, config, validation, swagger vb.
  ```
- [x] **0.4** — Prisma'yı initialize et
- [x] **0.5** — `.env` dosyasını yapılandır (JWT_SECRET, DATABASE_URL vb.)
- [x] **0.6** — PostgreSQL veritabanını oluştur (Port 5433 olarak çakışma önlendi)
- [x] **0.7** — `tsconfig.json` strict modu aktif et
- [x] **0.8** — ESLint + Prettier konfigürasyonu ayarlandı
- [x] **0.9** — Proje temizliği yapıldı

### Kabul Kriteri
- [x] `yarn start:dev` ile NestJS çalışıyor
- [x] Prisma PostgreSQL'e bağlanabiliyor

---

## Faz 0.5 — Frontend Modernizasyonu (Vite + TS)

> **Amaç:** Mevcut React projesini Vite'e taşı ve TypeScript'e geçişi başlat.  
> **Tahmini Süre:** ~1 gün

### Yapılacaklar

- [ ] **0.5.1** — Vite Bağımlılıklarını Ekle:
  ```bash
  cd frontend
  yarn add -D vite @vitejs/plugin-react typescript @types/react @types/react-dom
  yarn remove react-scripts @craco/craco
  ```
- [ ] **0.5.2** — `vite.config.ts` oluştur ve Alias ayarlarını yap (@/ -> src/).
- [ ] **0.5.3** — `public/index.html` dosyasını kök dizine taşı ve `<script type="module" src="/src/index.jsx"></script>` ekle.
- [ ] **0.5.4** — `package.json` scriptlerini güncelle (start -> vite, build -> vite build).
- [ ] **0.5.5** — TypeScript Konfigürasyonu:
  - `tsconfig.json` oluştur.
  - Dosya uzantılarını yavaş yavaş `.js/.jsx` -> `.ts/.tsx` olarak değiştir.
- [ ] **0.5.6** — TanStack Query (React Query) Kurulumu:
  ```bash
  yarn add @tanstack/react-query @tanstack/react-query-devtools
  ```

### Kabul Kriteri
- [x] Vite dev server çalışıyor.
- [x] TypeScript konfigürasyonu aktif.
- [x] Build işlemi (temel) tamamlanıyor.

---

## Faz 1 — Veritabanı Şeması (Prisma)

> **Amaç:** Tüm veri modellerini Prisma schema'da tanımla, ilk migration'ı çalıştır.  
> **Tahmini Süre:** ~3 saat

### Yapılacaklar

- [x] **1.1** — `prisma/schema.prisma` dosyası oluşturuldu ve modeller tanımlandı.
- [x] **1.2** — İlk migration (20260211190040_init) oluşturuldu ve uygulandı.
- [x] **1.3** — Prisma Client generate edildi.
- [x] **1.4** — `PrismaService` oluşturuldu.
- [x] **1.5** — `PrismaModule` global modül olarak oluşturuldu.
- [ ] **1.6** — Seed script (Henüz yapılmadı, manuel test edildi).

### Kabul Kriteri
- [x] `npx prisma migrate dev` başarılı çalışıyor
- [x] PostgreSQL'de tüm tablolar oluşmuş (Port 5433)
- [x] `npx prisma generate` ile Client hazır
- [x] FK constraint'ler aktif

---

## Faz 2 — Auth Modülü

> **Amaç:** JWT tabanlı kimlik doğrulama, rol bazlı yetkilendirme  
> **Tahmini Süre:** ~3 saat  
> **Mevcut Kaynak:** `server.py` satır 312–399

### Dosya Yapısı
```
src/auth/
├── auth.module.ts
├── auth.controller.ts          # POST /auth/register, /auth/login, GET /auth/me
├── auth.service.ts             # register, login, validateUser
├── strategies/
│   └── jwt.strategy.ts         # Passport JWT Strategy
├── guards/
│   ├── jwt-auth.guard.ts       # JWT doğrulama
│   └── roles.guard.ts          # Rol bazlı erişim kontrolü
├── decorators/
│   ├── current-user.decorator.ts  # @CurrentUser() parametresi
│   └── roles.decorator.ts        # @Roles('admin') dekoratörü
└── dto/
    ├── register.dto.ts         # email, password, name, role, companyId, phone
    ├── login.dto.ts            # email, password
    └── user-response.dto.ts    # id, email, name, role, companyId, phone, createdAt
```

### Yapılacaklar

- [x] **2.1** — `AuthModule` oluşturuldu.
- [x] **2.2** — DTO'lar temel olarak servislerde/controllerlarda tanımlandı (DTO dosyalarına taşınacak).
- [x] **2.3** — `AuthService` (register, login, validateUser) implement edildi.
- [x] **2.4** — `JwtStrategy` (Passport) implement edildi.
- [x] **2.5** — Guard'lar (`JwtAuthGuard`, `RolesGuard`) implement edildi.
- [x] **2.6** — `@Roles()` dekoratörü hazır.
- [x] **2.7** — `AuthController` endpoint'leri implement edildi: `/login`, `/register`, `/me`.

### Endpoint Eşleştirme (Eski → Yeni)
| Eski (Python) | Yeni (NestJS) | Notlar |
|---|---|---|
| `POST /api/auth/register` | `POST /api/auth/register` | Aynı |
| `POST /api/auth/login` | `POST /api/auth/login` | Aynı |
| `GET /api/auth/me` | `GET /api/auth/me` | Aynı |

### Kabul Kriteri
- [x] Kayıt ve giriş çalışıyor (test edildi)
- [x] JWT token ile korumalı endpoint'ler erişilebilir
- [x] `8001/api/auth/register` ile ilk kullanıcı oluşturuldu.

---

## Faz 3 — Temel CRUD Modülleri

> **Amaç:** Companies, Users, Assets modüllerini implement et  
> **Tahmini Süre:** ~4 saat  
> **Mevcut Kaynak:** `server.py` satır 401–607

### Her modül için standart yapı:
```
src/{module}/
├── {module}.module.ts
├── {module}.controller.ts
├── {module}.service.ts
└── dto/
    ├── create-{module}.dto.ts
    └── update-{module}.dto.ts
```

### 3A — Companies Modülü

- [x] **3A.1** — `CompaniesModule` scaffolding yapıldı.
- [x] **3A.2** — DTO'lar tanımlandı (`CreateCompanyDto`, `UpdateCompanyDto`) ve `class-validator` ile doğrulama eklendi.
- [x] **3A.3** — `CompaniesService` implement edildi.
- [x] **3A.4** — `CompaniesController` implement edildi.
- [x] **3A.5** — E2E Testleri yazıldı ve başarıyla tamamlandı (`test/company.e2e-spec.ts`).
- [x] **3A.6** — Frontend entegrasyonu sağlandı (snake_case -> camelCase dönüşümü yapıldı).

### 3B — Users Modülü

- [x] **3B.1** — `UsersModule` scaffolding yapıldı.
- [x] **3B.2** — `UsersService` implement edildi (Teknisyen filtresi dahil).
- [x] **3B.3** — `UsersController` temel CRUD hazır.
  - `GET /api/users` — @Roles('admin')
  - `GET /api/users/technicians` — @Roles('admin', 'technician')
  - `POST /api/users/create` — @Roles('admin')
  - `DELETE /api/users/:id` — @Roles('admin')

### 3C — Assets Modülü

- [x] **3C.1** — `AssetsModule` scaffolding yapıldı.
- [x] **3C.2** — DTO'ları tanımlandı.
- [x] **3C.3** — `AssetsService` implement edildi.
- [x] **3C.4** — `AssetsController` implement edildi.
  - CRUD endpointleri, filtreleme query params ile

### Kabul Kriteri
- [x] Tüm CRUD operasyonları çalışıyor
- [x] Rol bazlı erişim kontrolleri aktif
- [x] [x] E2E Testleri 5/5 geçti.
- [x] Frontend'de listeleme ve düzenleme (camelCase uyumlu) çalışıyor.

---

## Faz 4 — İş Mantığı Modülleri

> **Amaç:** Tickets, Proposals, Service Forms, Notifications modüllerini implement et  
> **Tahmini Süre:** ~6 saat  
> **Mevcut Kaynak:** `server.py` satır 609–1077

### 4A — Notifications Modülü (önce bu, diğerleri buna bağımlı)

- [x] **4A.1** — `NotificationModule` scaffolding yapıldı.
- [x] **4A.2** — `NotificationService` implement edildi (create, findAllForUser, markRead, markAllRead).
- [x] **4A.3** — `NotificationController` implement edildi.

### 4B — Tickets Modülü

- [x] **4B.1** — `TicketsModule` scaffolding yapıldı.
- [x] **4B.2** — DTO'ları tanımlandı.
- [x] **4B.3** — `TicketsService` implement edildi.
  - [x] `create()`: Ticket oluştur + bildirim gönder.
  - [x] `findAll()`: Rol bazlı filtreleme + Prisma include.
  - [x] `findOne()`: Frontend uyumlu mapping dahil.
  - [x] `update()`: Atama ve durum değişikliğinde bildirim gönder.
  - [x] `remove()`
- [x] **4B.4** — `TicketsController` implement edildi.
  - [x] Filtreleme: status, companyId, assigned_to.
  - [x] Rol bazlı veri erişimi (customer: kendi şirketi, technician: atanan ticketlar).

### 4C — Service Forms Modülü

- [x] **4C.1** — `ServiceFormsModule` scaffolding bitti.
- [x] **4C.2** — DTO'lar ve Mapper tanımlandı.
- [x] **4C.3** — `ServiceFormsService`:
  - [x] `findAll()`: Rol bazlı filtreleme dahil.
  - [x] `create()`: Mapper desteği ile.
- [x] **4C.4** — `ServiceFormsController` CRUD endpointleri hazır.

### 4D — Proposals Modülü

- [x] **4D.1** — `ProposalsModule` scaffolding bitti.
- [x] **4D.2** — DTO'lar ve Mapper tanımlandı.
- [x] **4D.3** — `ProposalsService` temel CRUD ve Mapper tamam.
- [x] **4D.4** — `ProposalsController` implement edildi.

### Kabul Kriteri
- Ticket oluşturunca bildirim otomatik oluşuyor
- Servis formu imzalandığında ticket "completed" oluyor
- Teklif toplamları doğru hesaplanıyor
- İlişkili veriler tek sorguda geliyor (N+1 sorgu yok)

---

## Faz 5 — Otel CRM Modülleri

> **Amaç:** Guest Requests, Guests, WhatsApp entegrasyonu  
> **Tahmini Süre:** ~6 saat  
> **Mevcut Kaynak:** `server.py` satır 1202–1715

### 5A — WhatsApp Entegrasyon Servisi (önce bu)

- [ ] **5A.1** — `src/integrations/whatsapp/` klasörü oluştur:
  ```
  src/integrations/whatsapp/
  ├── whatsapp.module.ts
  ├── whatsapp.service.ts       # Meta + Twilio dual provider
  └── whatsapp.config.ts        # Config interface
  ```
- [x] **5A.1** — `WhatsappModule` oluşturuldu (Twilio Entegrasyonu).
- [x] **5A.2** — `WhatsappService` implement edildi:
  - `sendMessage(to, message)`: Twilio üzerinden gönderim.
  - Config: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_NUMBER`.

### 5B — Translation Servisi (AI Çeviri)

- [x] **5B.1** — `LlmModule` oluşturuldu.
- [x] **5B.2** — `TranslationService` implement edildi:
  - `translateToTurkish(message)`: Gemini API ile çeviri.
  - Config: `GEMINI_API_KEY`.

### 5C — Guest Requests Modülü (CRM Ana Modül)

- [x] **5C.1** — `CrmModule` ve `GuestRequest` bitti.
- [x] **5C.2** — DTO'lar ve Mapper hazır.
- [x] **5C.3** — `GuestRequestsService`:
  - [x] `create()` ve `update()`: Atama bildirimleri dahil.
  - [x] `findAll()`: Rol bazlı filtreleme dahil.
- [x] **5C.5** — AI Çeviri ve WhatsApp Entegrasyonu tamamlandı.

- [x] **5D.1** — Guests modülü:
  ```
  src/crm/guests/
  ├── guests.controller.ts
  ├── guests.service.ts
  └── dto/
      └── create-guest.dto.ts
  ```
- [x] **5D.2** — `GuestsService`:
  - [x] `findAll()`: Misafir listesi
  - [x] `create()`: Misafir oluştur + hoş geldiniz WhatsApp mesajı
  - [x] `sendWelcome()`: Hoş geldiniz mesajını tekrar gönder

### Endpoint Eşleştirme
| Eski | Yeni | Notlar |
|---|---|---|
| `CRUD /api/crm/requests` | `CRUD /api/crm/requests` | Aynı |
| `GET /api/crm/stats` | `GET /api/crm/stats` | Aynı |
| `POST /api/crm/translate` | `POST /api/crm/translate` | Aynı |
| `GET /api/crm/guests` | `GET /api/crm/guests` | Aynı |
| `POST /api/crm/guests` | `POST /api/crm/guests` | Aynı |
| `POST /api/crm/guests/:id/welcome` | `POST /api/crm/guests/:id/welcome` | Aynı |

### Kabul Kriteri
- Misafir talebi oluşturunca AI çevirisi çalışıyor
- WhatsApp mesajı gönderiliyor (Meta veya Twilio)
- CRM istatistikleri departman ve öncelik bazında doğru
- Ortalama çözüm süresi hesaplanıyor

---

## Faz 6 — Otel Operasyon Modülleri

> **Amaç:** Bar Stock, Reservations, Reviews, Menu modülleri  
> **Tahmini Süre:** ~4 saat  
> **Mevcut Kaynak:** `server.py` satır 1715–2099

### 6A — Bar Stock Modülü
- [x] **6A.1** — `BarStockModule` scaffolding.
- [x] **6A.2** — `BarStockService`: findByDate, save (upsert), export.
- [x] **6A.3** — `BarStockController`: CRUD ve Export endpointleri.

### 6B — Reservations Modülü
- [x] **6B.1** — `ReservationsModule` scaffolding.
- [x] **6B.2** — `ReservationsService`: Tarihe göre listeleme, oluşturma + WhatsApp onay mesajı.
- [x] **6B.3** — `ReservationsController`.

### 6C — Reviews Modülü
- [x] **6C.1** — `ReviewsModule` scaffolding.
- [x] **6C.2** — `ReviewsService`: Manuel yorum ekleme, Google Places API'den çekme.
- [x] **6C.3** — Entegrasyon: Google Places API entegrasyonu tamamlandı.

### 6D — Menu Modülü
- [x] **6D.1** — `MenuModule` scaffolding.
- [x] **6D.2** — `MenuService`: Restoran ve menü yönetimi, görsel yükleme desteği.
- [x] **6D.3** — `MenuController`.

### Kabul Kriteri
- [x] Bar stok kayıt ve geri yükleme çalışıyor.
- [x] Rezervasyon oluşturunca WhatsApp bildirimi gidiyor.
- [x] Google yorumları çekilebiliyor.
- [x] Menü CRUD çalışıyor, görsel yükleme dahil.

---

## Faz 7 — Dashboard, Dosya Yükleme & Ortak Servisler

> **Amaç:** Dashboard istatistikleri, dosya upload, health check  
> **Tahmini Süre:** ~2 saat  
> **Mevcut Kaynak:** `server.py` satır 1013–1077

### 7A — Dashboard Modülü

- [x] **7A.1** — `DashboardModule` oluşturuldu.
- [x] **7A.2** — `DashboardService.getStats()` implement edildi (Garanti hesaplama dahil).
- [x] **7A.3** — `GET /api/dashboard/stats` endpoint'i hazır.

### 7B — File Upload Modülü

- [x] **7B.1** — `UploadModule` scaffolding
- [x] **7B.2** — Multer konfigürasyonu (dosya boyutu, tip limiti)
- [x] **7B.3** — `POST /api/upload` — Dosya yükleme
- [x] **7B.4** — `GET /api/files/:id` — Dosya indirme (static serve)

### 7C — Inventory (KVKK) Modülü

- [x] **7C.1** — `InventoryModule` scaffolding
- [x] **7C.2** — CRUD servis & controller
- [x] **7C.3** — Filtreleme: companyId, deviceType

### 7D — Health Check

- [x] **7D.1** — `GET /api/health` endpoint'i

### 7E — CORS & Global Yapılandırma

- [x] **7E.1** — `main.ts`'de CORS, global pipes, Swagger setup:
  ```typescript
  app.enableCors({
    origin: process.env.CORS_ORIGINS?.split(',') || '*',
    credentials: true,
  });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.setGlobalPrefix('api');

  const config = new DocumentBuilder()
    .setTitle('Orwion CRM API')
    .setVersion('2.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  ```

### Kabul Kriteri
- Dashboard istatistikleri doğru
- Dosya yükleme ve indirme çalışıyor
- `/docs` adresinde Swagger UI açılıyor
- Health check 200 dönüyor
- CORS doğru yapılandırılmış

---

## Faz 8 — Veri Migrasyonu & Demo Verisi

- [x] **8.1** — Seed scripti (`scripts/seed-demo-data.ts`) oluşturuldu.
- [x] **8.2** — Tüm modüller (Kullanıcılar, Şirketler, Varlıklar, Talepler, Stok vb.) için gerçekçi Türkçe veriler üretildi.
- [x] **8.3** — Veritabanı başarıyla yapılandırıldı ve populate edildi.
  - Prisma `createMany()` ile PostgreSQL'e yaz
- [ ] **8.4** — Doğrulama: Kayıt sayılarını karşılaştır
- [ ] **8.5** — Şifreleri olduğu gibi taşı (bcrypt hash'ler her iki tarafta da çalışır)

### Kabul Kriteri
- Tüm veriler PostgreSQL'e taşınmış
- Kayıt sayıları eşleşiyor
- İlişkiler doğru (FK'lar geçerli)
- Mevcut kullanıcılar eski şifreleriyle giriş yapabiliyor

---

## Faz 9 — API Entegrasyonu & Tip Güvenliği

> **Amaç:** Frontend'i yeni backend'e bağla, NestJS DTO'larını frontend interface'leri olarak kullan.  
> **Tahmini Süre:** ~1 gün

### Yapılacaklar

- [ ] **9.1** — API Servis Katmanı Güncelleme:
  - `lib/api.js` dosyasını `lib/api.ts` yap.
  - Axios instance'ı NestJS portuna (3001) yönlendir.
- [ ] **9.2** — Tip Tanımlamaları:
  - Backend'deki Prisma modellerine uygun `types/` klasörü oluştur.
  - `User`, `Ticket`, `Company` gibi temel tipleri tanımla.
- [ ] **9.3** — snake_case → camelCase Dönüşümü:
  - Frontend'de API'dan gelen verileri `camelCase` bekleyecek şekilde güncelle.
  - Örn: `ticket.company_name` -> `ticket.companyName`
- [ ] **9.4** — React Query Hook'ları Oluştur:
  - Her modül için (tickets, companies vb.) custom hook'lar yaz:
    ```typescript
    export const useTickets = () => useQuery({ queryKey: ['tickets'], queryFn: fetchTickets });
    ```
- [ ] **9.5** — Sayfa Testleri:
  - Tüm CRUD formlarını yeni API ile test et.

### Kabul Kriteri
- Frontend tüm sayfalarla çalışıyor
- Login/Register + korumalı sayfalar erişilebilir
- CRUD operasyonları hatasız
- WhatsApp bildirimleri gönderiliyor

---

## Faz 10 — Test, Polish & Deploy

> **Amaç:** E2E testler, son düzeltmeler, deployment  
> **Tahmini Süre:** ~3 saat

### Yapılacaklar

- [ ] **10.1** — E2E testler yaz:
  ```
  test/
  ├── auth.e2e-spec.ts
  ├── companies.e2e-spec.ts
  ├── tickets.e2e-spec.ts
  └── crm.e2e-spec.ts
  ```
- [ ] **10.2** — Error handling gözden geçir:
  - Global exception filter
  - Prisma hata dönüşümleri (P2002 unique constraint → 409 Conflict)
  - Validasyon hata formatı
- [ ] **10.3** — Logging ayarla:
  - Request/response logging (NestJS Logger)
  - Error logging
- [ ] **10.4** — Performance check:
  - N+1 sorgu kontrolü
  - Gereksiz include'lar kaldır
  - Index önerileri (`@@index` Prisma'da)
- [ ] **10.5** — README.md güncelle (yeni stack bilgileriyle)
- [ ] **10.6** — `backend-python/` klasörünü arşivle veya sil
- [ ] **10.7** — Deployment hazırlığı:
  - `Dockerfile` oluştur
  - `docker-compose.yml` (NestJS + PostgreSQL)
  - Production build: `yarn build`
  - PM2 veya Docker ile çalıştırma
- [ ] **10.8** — Prisma migration'ları production'a uygula:
  ```bash
  npx prisma migrate deploy
  ```

### Kabul Kriteri
- Tüm E2E testler geçiyor
- Swagger dökümantasyonu eksiksiz
- Production build hatasız
- Docker ile ayağa kalkıyor
- Eski backend güvenli şekilde arşivlenmiş

---

## Faz 11 — Gelişmiş İletişim & Twilio Entegrasyonu (Future Phase)

> **Amaç:** Tam kapsamlı WhatsApp CRM ve İletişim Merkezi oluşturulması. Twilio 24-saat kuralı yönetimi, şablon mesajlar ve çift yönlü sohbet geçmişi.
> **Tahmini Süre:** ~2-3 gün (Ekstra)

### 11A — Twilio Şablon Yönetimi
- [ ] **11A.1** — Şablon Veritabanı Şeması:
  - `WhatsappTemplate` tablosu: `sid`, `name`, `content`, `variables`, `status`, `language`.
- [ ] **11A.2** — Şablon Servisi (`WhatsappTemplateService`):
  - `syncTemplates()`: Twilio API'den şablonları çek ve veritabanına kaydet.
  - `getTemplate(name)`: İlgili şablonu getir.
  - `renderTemplate(name, variables)`: Değişkenleri (örn: {{1}}) gerçek verilerle doldur.
- [ ] **11A.3** — Şablon Yönetim Arayüzü (Frontend):
  - Şablonları listeleme.
  - Önizleme ekranı.

### 11B — Çift Yönlü Sohbet (Conversations)
- [ ] **11B.1** — Konuşma Geçmişi Şeması:
  - `Conversation` tablosu: `guestId`, `lastMessageAt`, `status` (active, closed).
  - `Message` tablosu: `conversationId`, `direction` (inbound/outbound), `status` (sent, delivered, read), `content`, `type` (text, template, media), `sid`.
- [ ] **11B.2** — Webhook Entegrasyonu:
  - `POST /api/webhooks/twilio`: Gelen mesajları yakala.
  - Mesajı veritabanına kaydet.
  - İlgili misafir/talep ile eşleştir.
  - WebSocket (Socket.io) ile frontend'e canlı bildirim gönder.
- [ ] **11B.3** — İletişim Merkezi Arayüzü (Frontend):
  - Sohbet Listesi: Aktif ve geçmiş sohbetler.
  - Chat Penceresi: WhatsApp Web benzeri arayüz.
  - Entegrasyon: Sohbet içinden "Talep Oluştur" butonu.

### 11C — 24 Saat Kuralı Yönetimi
- [ ] **11C.1** — Session Takibi:
  - Misafirin son mesaj zamanını takip et.
  - 24 saat geçtiyse input alanını kilitle veya sadece "Şablon" seçimine izin ver.
- [ ] **11C.2** — Akıllı Gönderim:
  - `sendMessage` servisini güncelle:
    - Son mesaj < 24 saat ise -> Serbest metin gönder.
    - Son mesaj > 24 saat ise -> Hata dön veya Şablon Seçimine yönlendir.

### Kabul Kriteri
- Tüm WhatsApp trafiği (giden/gelen) veritabanında saklanıyor.
- Twilio şablonları sistemden seçilip gönderilebiliyor.
- Operatör, misafir yanıt verdiğinde anlık görüyor ve yanıtlayabiliyor.
- 24 saat kuralı kullanıcı dostu şekilde yönetiliyor.

---

## Faz 12 — PWA (Progressive Web App) Entegrasyonu

> **Amaç:** Web uygulamasının mobil cihazlara "native app" gibi yüklenebilmesini sağlamak ve çevrimdışı çalışma yetenekleri kazandırmak.
> **Tahmini Süre:** ~1 gün

### 12A — PWA Konfigürasyonu
- [x] **12A.1** — `vite-plugin-pwa` kurulumu ve konfigürasyonu (`vite.config.ts`).
- [x] **12A.2** — `manifest.json` oluşturulması:
  - App Name: Orwion CRM
  - Short Name: Orwion
  - Icons: 192x192, 512x512
  - Theme Color & Background Color
  - Display: standalone
- [x] **12A.3** — Service Worker kaydı (`RegisterSW`).

### 12B — Kurulum (Install) Arayüzü
- [x] **12B.1** — `beforeinstallprompt` event'inin yakalanması.
- [x] **12B.2** — `PwaInstallPrompt` komponentinin oluşturulması:
  - Kullanıcıya "Ana Ekrana Ekle" butonu gösterilmesi.
  - Kurulum reddedilirse veya kurulursa prompt'un saklanması.
  - iOS cihazlar için özel yönerge (Safari -> Ana Ekrana Ekle) gösterilmesi.

### Kabul Kriteri
- [x] Uygulama Chrome/Safari üzerinden "Uygulamayı Yükle" seçeneği sunuyor (Android test edildi).
- [x] Yüklendikten sonra splash screen ve bağımsız pencerede açılıyor.
- [x] Çevrimdışı (offline) durumda temel arayüz (veya özel offline sayfası) görüntüleniyor.

**Not:** iOS tarafı fiziksel cihazda henüz test edilmemiştir, ancak gerekli yönlendirme kodları eklenmiştir.

---

## Faz 13 — Multi-Tenancy & Veri İzolasyonu

> **Amaç:** CRM'in birden fazla müşteriye (Otel/Şirket) aynı anda hizmet verebilmesi için verilerin şirket bazlı izole edilmesi. Her şirket sadece kendi verisini görür, Süper Admin her şeyi görür.
> **Tahmini Süre:** ~2 gün

### 13A — Veritabanı Şeması Güncellemesi
- [x] **13A.1** — `schema.prisma` güncellemesi:
  - `GuestRequest`, `Guest`, `Reservation`, `Review`, `BarStock` tablolarına `companyId` alanı eklenmesi.
  - `Company` tablosu ile ilişkilendirilmesi (`@relation`).
  - Mevcut veriler için migration scripti (varsayılan bir şirket ID'si ataması).

### 13B — Backend Servis Güncellemesi
- [x] **13B.1** — `CurrentCompany` Decorator:
  - Giriş yapan kullanıcının `companyId` bilgisini otomatik alan decorator.
- [x] **13B.2** — Global Guard veya Service Filtrelemesi:
  - **Süper Admin:** Tüm verileri görebilir (filtresiz).
  - **Normal Kullanıcı/Admin:** Sadece kendi `companyId` verilerini görebilir (`where: { companyId: user.companyId }`).
  - İlgili servisler: `GuestRequestService`, `GuestsService`, `ReservationsService`, `ReviewsService`.

### 13C — Süper Admin Paneli
- [x] **13C.1** — Tüm şirketlerin özetini gören "Master Dashboard".
- [x] **13C.2** — Şirketler arası geçiş yapabilme (Impersonation) yeteneği.

### Kabul Kriteri
- [x] A Oteli admini giriş yaptığında B Otelinin misafirlerini göremez.
- [x] Süper Admin giriş yaptığında tüm otelleri seçebilir ve yönetebilir.
- [x] Veritabanında `companyId` olmadan yetim (orphan) kayıt oluşturulamaz.

---

## Faz 14 — Misafir Portalı & Otantikasyonu

> **Amaç:** Otel misafirlerinin şifresiz, sadece Oda No ve Soyisim gibi bilgilerle sisteme giriş yapıp kendi taleplerini/rezervasyonlarını yönetebilmesi.
> **Tahmini Süre:** ~2 gün

### 14A — Misafir Auth Mekanizması (Backend)
- [x] **14A.1** — `GuestAuthModule` oluşturulması.
- [x] **14A.2** — `POST /api/auth/guest/login`:
  - Input: `roomNumber`, `lastName`.
  - İşleyiş: `Guest` tablosunda eşleşme kontrolü.
  - Output: `guest_token` (JWT, role: 'guest').
- [x] **14A.3** — `GuestJwtStrategy` ve `GuestGuard`:
  - Sadece misafir token'ı ile erişilebilen endpoint'lerin korunması.

### 14B — Misafir Giriş Arayüzü (Frontend)
- [x] **14B.1** — `GuestLogin.jsx` sayfası:
  - Oda No ve Soyisim giriş formu.
  - QR Kod ile otomatik giriş desteği (Query param: `/login?room=101&token=...`).
- [x] **14B.2** — `GuestRoute` bileşeni:
  - `/guest/*` altındaki sayfaların misafir token'ı ile korunması.
- [x] **14B.3** — Ana Giriş Sayfası Entegrasyonu:
  - `/login` sayfasında "Misafir Girişi" butonu eklenmesi.

### 14C — Misafir Deneyimi (UX)
- [x] **14C.1** — Misafir Dashboard:
  - Hoş geldiniz mesajı, aktif talepler özeti.
  - Servisler (Menü, Rezervasyon, İstek) hızlı erişim butonları.

### Kabul Kriteri
- [x] Misafir, Oda No ve Soyisim ile giriş yapabiliyor.
- [x] Misafir sadece kendi taleplerini ve rezervasyonlarını görebiliyor.
- [x] Admin panelindeki kullanıcılar ile misafirlerin login sessionları çakışmıyor.

---

## Faz 15 — Anketler Modülü

> **Amaç:** Misafir memnuniyetini ölçmek için dinamik anketler oluşturma ve yanıtlama sistemi.
> **Tahmini Süre:** ~2 gün

### 15A — Veritabanı Şeması
- [x] **15A.1** — `Survey`, `SurveyQuestion`, `SurveyOption`, `SurveyResponse` modellerinin eklenmesi.
- [x] **15A.2** — `companyId` ile izolasyon sağlanması.

### 15B — Backend Geliştirme
- [x] **15B.1** — Anket oluşturma ve yönetme (Admin).
- [x] **15B.2** — Misafirlerin anket doldurabilmesi için public/guest API.
- [x] **15B.3** — Sonuçların analitik olarak raporlanması.
- [x] **15B.4** — E2E Testlerin yazılması (`surveys.e2e-spec.ts`).

---

## Faz 16 — Güvenlik (Auth) & İlk Kurulum (Setup Wizard)

> **Amaç:** Sistem güvenliği gereği açık olan dışarıdan kullanıcı kayıt (`register`) işleminin kapatılması ve, sistemin 0'dan kurulduğu senaryolarda devreye girecek olan İlk Kurulum Sihirbazı'nın (Setup Wizard) geliştirilmesi. Adminlerin sadece kendi şirketlerine kullanıcı ekleyebilmesinin zorunlu kılınması.
> **Tahmini Süre:** ~1 gün

### 16A — Backend (Auth & Setup API)
- [x] **16A.1** — `POST /api/auth/register` rotasının kapatılması veya sadece kurulum esnası/Super Admin tarafından kullanılabilir hale getirilmesi.
- [x] **16A.2** — `GET /api/setup/status` endpointi: Veritabanında (Super Admin/Admin) rolünde hiç kullanıcı var mı kontrolü.
- [x] **16A.3** — `POST /api/setup/init` endpointi: İlk şirket, yönetici kullanıcı ve temel departman/bar ayarlarının sisteme seedlenmesi.
- [x] **16A.4** — `POST /api/users/create` kısıtlamaları: Admin sadece kendi `companyId`sine kullanıcı ekleyebilir, Super Admin ise şirket seçebilir.

### 16B — Frontend (Setup Wizard & Yönlendirmeler)
- [x] **16B.1** — Auth kontrollerine `SetupGuard` eklenmesi: Eğer uygulama `/api/setup/status` sonucunda "kullanıcı yok" yanıtı alırsa diğer tüm bileşenleri engelleyip zorunlu olarak `/setup` sayfasına (`SetupWizard.jsx`) yönlendirmesi.
- [x] **16B.2** — `SetupWizard.jsx` Sayfasının Geliştirilmesi:
    - Adım 1: "Orwion CRM'e Hoş Geldiniz!" Karşılama ekranı.
    - Adım 2: İlk Şirket (Otel/Tesis) bilgilerinin alınması (İsim, Telefon vb.).
    - Adım 3: Süper Yönetici (Sistem Yöneticisi) Hesap bilgilerinin (Email, Şifre) belirlenmesi.
    - Adım 4: Kurulum tamamlama animasyonu ve `/login`'e yönlendirme.
- [x] **16B.3** — `Register.jsx` Sayfasının kaldırılması veya devre dışı bırakılması.
- [x] **16B.4** — Kullanıcı oluşturma formu (`Users.jsx`) güncellenecek. Adminler için şirket seçimi devre dışı/otomatik atanacak, Super Adminler için şirket listesi açılacak.

---

## Faz 17 — Ayarlar Modülü

> **Amaç:** Sistem ve şirket bazlı konfigürasyonların yönetilmesi.
> **Tahmini Süre:** ~1 gün

### 17A — Şirket Ayarları
- [ ] **17A.1** — Logo, renk paleti ve otel iletişim bilgileri yönetimi.
- [ ] **17A.2** — Çalışma saatleri ve departman tanımlamaları.
- [ ] **17A.3** — Şirket/Otel bazında Modül (Örn: Biletler, Envanter, CRM vs.) Aktif/Pasif etme yeteneği (Sadece Super Admin kontrolünde).

### 17B — Entegrasyon Ayarları
- [ ] **17B.1** — WhatsApp şablonları ve API anahtarları yönetimi (Admin).
- [ ] **17B.2** — Bildirim tercihleri.

---

## Faz 18 — Raporlar Modülü

> **Amaç:** Verilerin anlamlı çıktılara dönüştürülmesi ve dışa aktarılması.
> **Tahmini Süre:** ~2 gün

### 17A — İstatistiksel Raporlar
- [ ] **17A.1** — Departman bazlı performans raporları.
- [ ] **17A.2** — Misafir talep çözüm süreleri analizi.

### 17B — Dışa Aktarma (Export)
- [ ] **17B.1** — PDF Rapor oluşturma (Örn: Günlük operasyon raporu).
- [ ] **17B.2** — Excel ve CSV formatlarında veri aktarımı.

---

---

## Faz 18 — Görsel İyileştirmeler & Tema Desteği

> **Amaç:** Uygulamanın görsel kalitesini artırmak ve kullanıcı tercihlerine göre tema seçeneği sunmak.
> **Tahmini Süre:** ~2 gün

### 18A — Global Dark Mode (Opsiyonel)
- [ ] **18A.1** — `next-themes` veya benzeri bir kütüphane ile merkezi tema yönetimi.
- [ ] **18B.1** — Tüm modüllerin `dark:` sınıfları ile uyumlu hale getirilmesi.
- [ ] **18C.1** — Kullanıcının tema tercihinin veritabanına/localStorage'a kaydedilmesi.

---

---

## Faz 18 — Görsel İyileştirmeler & Tema Desteği

> **Amaç:** Uygulamanın görsel kalitesini artırmak ve kullanıcı tercihlerine göre tema seçeneği sunmak.
> **Tahmini Süre:** ~2 gün

### 18A — Global Dark Mode (Opsiyonel)
- [ ] **18A.1** — `next-themes` veya benzeri bir kütüphane ile merkezi tema yönetimi.
- [ ] **18B.1** — Tüm modüllerin `dark:` sınıfları ile uyumlu hale getirilmesi.
- [ ] **18C.1** — Kullanıcının tema tercihinin veritabanına/localStorage'a kaydedilmesi.

---

## Hedef Dosya Yapısı

```
CRM/
├── backend/                              # NestJS Backend
│   ├── src/
│   │   ├── main.ts                       # Bootstrap, CORS, Swagger, Global Pipes
│   │   ├── app.module.ts                 # Root module
│   │   │
│   │   ├── prisma/                       # Prisma Service (Global)
│   │   │   ├── prisma.module.ts
│   │   │   └── prisma.service.ts
│   │   │
│   │   ├── auth/                         # 🔐 Kimlik Doğrulama
│   │   │   ├── auth.module.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── strategies/jwt.strategy.ts
│   │   │   ├── guards/
│   │   │   │   ├── jwt-auth.guard.ts
│   │   │   │   └── roles.guard.ts
│   │   │   ├── decorators/
│   │   │   │   ├── current-user.decorator.ts
│   │   │   │   └── roles.decorator.ts
│   │   │   └── dto/
│   │   │
│   │   ├── companies/                    # 🏢 Şirketler
│   │   │   ├── companies.module.ts
│   │   │   ├── companies.controller.ts
│   │   │   ├── companies.service.ts
│   │   │   └── dto/
│   │   │
│   │   ├── users/                        # 👥 Kullanıcılar
│   │   │   ├── users.module.ts
│   │   │   ├── users.controller.ts
│   │   │   ├── users.service.ts
│   │   │   └── dto/
│   │   │
│   │   ├── assets/                       # 🖥️ Varlıklar
│   │   │   ├── assets.module.ts
│   │   │   ├── assets.controller.ts
│   │   │   ├── assets.service.ts
│   │   │   └── dto/
│   │   │
│   │   ├── tickets/                      # 🎫 Servis Talepleri
│   │   │   ├── tickets.module.ts
│   │   │   ├── tickets.controller.ts
│   │   │   ├── tickets.service.ts
│   │   │   └── dto/
│   │   │
│   │   ├── service-forms/                # 📋 Servis Formları
│   │   │   ├── service-forms.module.ts
│   │   │   ├── service-forms.controller.ts
│   │   │   ├── service-forms.service.ts
│   │   │   └── dto/
│   │   │
│   │   ├── proposals/                    # 💰 Teklifler
│   │   │   ├── proposals.module.ts
│   │   │   ├── proposals.controller.ts
│   │   │   ├── proposals.service.ts
│   │   │   └── dto/
│   │   │
│   │   ├── notifications/                # 🔔 Bildirimler
│   │   │   ├── notifications.module.ts
│   │   │   ├── notifications.controller.ts
│   │   │   └── notifications.service.ts
│   │   │
│   │   ├── dashboard/                    # 📊 Dashboard
│   │   │   ├── dashboard.module.ts
│   │   │   ├── dashboard.controller.ts
│   │   │   └── dashboard.service.ts
│   │   │
│   │   ├── inventory/                    # 🗄️ KVKK Envanter
│   │   │   ├── inventory.module.ts
│   │   │   ├── inventory.controller.ts
│   │   │   ├── inventory.service.ts
│   │   │   └── dto/
│   │   │
│   │   ├── upload/                       # 📤 Dosya Yükleme
│   │   │   ├── upload.module.ts
│   │   │   ├── upload.controller.ts
│   │   │   └── upload.service.ts
│   │   │
│   │   ├── crm/                          # 🏨 Otel CRM
│   │   │   ├── crm.module.ts
│   │   │   ├── guest-requests/
│   │   │   │   ├── guest-requests.controller.ts
│   │   │   │   ├── guest-requests.service.ts
│   │   │   │   └── dto/
│   │   │   ├── guests/
│   │   │   │   ├── guests.controller.ts
│   │   │   │   ├── guests.service.ts
│   │   │   │   └── dto/
│   │   │   └── stats/
│   │   │       ├── crm-stats.controller.ts
│   │   │       └── crm-stats.service.ts
│   │   │
│   │   ├── bar-stock/                    # 🍸 Bar Stok
│   │   │   ├── bar-stock.module.ts
│   │   │   ├── bar-stock.controller.ts
│   │   │   ├── bar-stock.service.ts
│   │   │   └── dto/
│   │   │
│   │   ├── reservations/                 # 🍽️ Rezervasyonlar
│   │   │   ├── reservations.module.ts
│   │   │   ├── reservations.controller.ts
│   │   │   ├── reservations.service.ts
│   │   │   └── dto/
│   │   │
│   │   ├── reviews/                      # ⭐ Yorumlar
│   │   │   ├── reviews.module.ts
│   │   │   ├── reviews.controller.ts
│   │   │   ├── reviews.service.ts
│   │   │   └── dto/
│   │   │
│   │   ├── menu/                         # 🍕 Restoran Menü
│   │   │   ├── menu.module.ts
│   │   │   ├── menu.controller.ts
│   │   │   ├── menu.service.ts
│   │   │   └── dto/
│   │   │
│   │   └── integrations/                 # 🔗 Dış Servis Entegrasyonları
│   │       ├── whatsapp/
│   │       │   ├── whatsapp.module.ts
│   │       │   └── whatsapp.service.ts
│   │       ├── google-places/
│   │       │   ├── google-places.module.ts
│   │       │   └── google-places.service.ts
│   │       └── llm/
│   │           ├── llm.module.ts
│   │           └── translation.service.ts
│   │
│   ├── prisma/
│   │   ├── schema.prisma                 # Veritabanı şeması
│   │   ├── migrations/                   # Migration dosyaları
│   │   └── seed.ts                       # Seed veriler
│   │
│   ├── scripts/
│   │   └── migrate-data.ts               # MongoDB → PostgreSQL migration
│   │
│   ├── test/                             # E2E testler
│   │   ├── auth.e2e-spec.ts
│   │   ├── companies.e2e-spec.ts
│   │   └── ...
│   │
│   ├── uploads/                          # Yüklenen dosyalar
│   ├── .env                              # Ortam değişkenleri
│   ├── package.json
│   ├── tsconfig.json
│   ├── nest-cli.json
│   └── Dockerfile
│
├── backend-python/                       # ⚠️ Eski backend (arşiv)
│   ├── server.py
│   └── requirements.txt
│
├── frontend/                             # React Frontend (Vite + TS)
│   ├── src/
│   │   ├── main.tsx                      # Entry point (Vite)
│   │   ├── App.tsx
│   │   ├── components/                   # Shadcn UI & Custom Components
│   │   ├── hooks/                        # Custom Hooks (React Query)
│   │   ├── lib/
│   │   │   └── api.ts                    # Axios instance
│   │   ├── types/                        # TypeScript Interfaces/Types
│   │   └── pages/                        # Page components
│   ├── public/
│   ├── index.html                        # Vite entry html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── package.json
│   └── .env
│
├── docker-compose.yml
├── MIGRATION_PLAN.md                     # Bu dosya
└── README.md
```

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
| 11 | Twilio Gelişmiş | ⬜ Bekliyor | — |
| 12 | PWA Entegrasyonu | ✅ Tamamlandı | 2026-02-14 |
| 13 | Multi-Tenancy | ✅ Tamamlandı | 2026-02-15 |
| 13A | Yetkilendirme Revizyonu | ✅ Tamamlandı | 2026-02-17 |
| 13B | Restoran/Menü Veri Fix | 🔧 Devam Ediyor | 2026-02-17 |
| 14 | Misafir Portalı | ⬜ Bekliyor | — |
| 15 | Anketler Modülü | ✅ Tamamlandı | 2026-02-17 |
| 16 | Kurulum Sihirbazı | ✅ Tamamlandı | 2026-03-02 |
| 17 | Ayarlar Modülü | ✅ Kısmen Tamamlandı (Devam Edecek) | 2026-03-02 |
| 18 | Görsel & Tema | ⬜ Bekliyor | — |
| 19 | Audit Log | ⬜ Bekliyor | — |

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

## Faz 19 — Audit Log (İşlem Geçmişi) Modülü

> **Amaç:** Sistemde yapılan tüm veri değişikliklerini (CREATE, UPDATE, DELETE) kimin, ne zaman ve nasıl yaptığını global olarak takip edebilmek. Güvenlik ve geriye dönük izlenebilirlik (Traceability) sağlamak.
> **Tahmini Süre:** ~1.5 - 2 gün

### Nasıl Yapılacak? (Mimari Yaklaşım)
1. **Veritabanı Modeli (`schema.prisma`):** `action`, `entity`, `entityId`, `oldData`, `newData`, `userId`, `companyId` alanlarını tutacak jenerik bir `AuditLog` modeli eklenecek.
2. **Context Yönetimi (`nestjs-cls`):** İsteği yapan kullanıcının (`userId`, `companyId`) bilgisini request yaşam döngüsü boyunca Request nesnesi yerine global ve asenkron (Async Local Storage) olarak taşıyabilmek için `nestjs-cls` paketi kurgulanacak.
3. **Prisma Client Extension (Global Hook):** DB katmanına giden tüm CRUD istekleri Prisma Extension özelliği ile (örn: `prisma.$extends`) izlenecek. Modelde bir güncelleme olduğunda, eski veri bulunacak, işlem tamamlanacak ve arkasından asenkron olarak `AuditLog` tablosuna log yazılacak. Bu sayede servis katmanlarındaki eski kodlara hiç dokunmadan global izleme sağlanacak.
4. **Frontend:** Admin paneline "İşlem Geçmişi" sayfası eklenecek.

### 19A — Veritabanı ve Şema Güncellemesi
- [ ] **19A.1** — `schema.prisma` dosyasına `AuditLog` modelinin eklenmesi.

### 19B — Kullanıcı Context Yönetimi (nestjs-cls)
- [ ] **19B.1** — `nestjs-cls` (Async Local Storage) kütüphanesinin kurulması.
- [ ] **19B.2** — `TenantInterceptor` içinde `userId` ve `companyId` bilgilerinin CLS context'ine aktarılması.

### 19C — Prisma Client Extension (Global Hook)
- [ ] **19C.1** — `prisma.service.ts` dosyasında Prisma Extensions kullanılarak CRUD operasyonlarının arasına girilmesi.
- [ ] **19C.2** — Modellerde yapılan işlemlerin otomatik algılanıp asenkron loglanması.

### 19D — Frontend İşlem Geçmişi Arayüzü
- [ ] **19D.1** — Admin paneline "İşlem Geçmişi" (Audit Logs) adında yeni bir sayfa eklenmesi (Tarih, Model, Kullanıcı, İşlem filtrelenebilir).

---

## Faz 20 — Loglama ve İzleme (Monitoring & Error Tracking)

> **Amaç:** Prod ortamında uygulamanın sorunsuz çalıştığından emin olmak; API isteklerini analiz etmek ve sunucu tarafında oluşan yazılımsal/çevresel hataları (Exceptions) anında tespit edebilmek.
> **Tahmini Süre:** ~1 gün

### Nasıl Yapılacak? (Mimari Yaklaşım)
1. **İstek ve Performans Logları (`nestjs-pino`):** Gelen her HTTP isteği, ne kadar sürdüğü (latency), istek gövdesi (body) gibi detayların renkli konsol veya dosya formatında yapılandırılmış JSON logu olarak kaydedilmesi.
2. **Yazılımsal Hata (Exception) Takibi (Sentry / GlitchTip):** Backend ve Frontend tarafında 500 kodu dönen tüm hata ve "Unhandled Exception" senaryolarında, hatanın satırı, kullanıcı bilgileri ve stack-trace ile birlikte kayıt edilmesi. Sentry veya açık kaynak muadili GlitchTip kullanılacak.

### 20A — Gelişmiş Loglama (Pino)
- [ ] **20A.1** — Backend projesine `nestjs-pino` ve `pino-http` paketlerinin kurulması.
- [ ] **20A.2** — `main.ts` ve global Logger modülünün Pino ile güncellenmesi.
- [ ] **20A.3** — Prod (canlı) ortam için konsola basılan logların düzenli formata sokulup (Log rotation) izlenmeye hazır hale getirilmesi.

### 20B — İzleme ve Hata Takip (Sentry / GlitchTip)
- [ ] **20B.1** — Backend'e `@sentry/nestjs` ve `@sentry/node` pakedinin kurulması.
- [ ] **20B.2** — NestJS'teki `GlobalExceptionFilter` içine (hata yakalayıcı blok) Sentry üzerinden log gönderim katmanının eklenmesi.
- [ ] **20B.3** — Performans takibi (Prisma sorgusu nerede yavaş?) için Sentry Profiling özelliğinin aktifleştirilmesi.
- [ ] **20B.4** — Sentry benzeri GlitchTip açık kaynak kurulum alternatifinin sunucuda ayarlanması (İsteğe bağlı Prod görevi).

---

## Faz 21 — Arka Plan İşleri ve Kuyruk Yönetimi (Background Jobs & Queue - BullMQ)

> **Amaç:** Whatsapp mesaj gönderimi, AI (Gemini/LLM) çeviri ve uzun süren istatistik/rapor oluşturma gibi işlemleri HTTP Request yaşam döngüsünden çıkarıp arka plandaki Worker (İşçi) sunuculara (Kuyruğa) paslamak. Bu sayede kullanıcı arayüzü "Yanıt Bekleniyor" durumunda donmaz ve anlık cevap verebilir.
> **Tahmini Süre:** ~2 gün

### Nasıl Yapılacak? (Mimari Yaklaşım)
1. **Queue (Kuyruk) Sunucusu:** NestJS dünyasında asenkron arka plan işlemleri (Jobs) için endüstri standardı **BullMQ (Redis destekli)** sistemidir. PostgreSQL veritabanımız yanına bir adet hızlı erişimli `Redis` önbelleği (Cache/Queue Database) kurulacak.
2. **Producer/Consumer Mimarisi:**
   - **Producer:** API'ye "Misafir oluştur" isteği geldiğinde, kayıt hemen veritabanına yazılır ve kullanıcıya anında `200 OK` dönülür. İşlem esnasında AI çevirisi ve WhatsApp mesajı `"send-welcome-message"` job'u olarak Kuyruğa fırlatılır.
   - **Consumer (Worker):** NestJS içinde (veya tamamen ayrı bir Microservice/Docker process'inde) dinleyen Worker süreci, Redis kuyruğuna düşen mesajı alır ve AI API'siyle haberleşip WhatsApp'ı gönderir. İşlem başarısız olursa belli aralıklarla X kere tekrar dene (Retry Mechanism) mekanizması devreye girer.

### 21A — Redis & BullMQ Altyapısının Kurulması
- [ ] **21A.1** — `docker-compose.yml` dosyasına `redis` servisinin (imajının) eklenmesi ve projede çalıştırılması.
- [ ] **21A.2** — Backend tarafına `@nestjs/bullmq` ve `bullmq` paketlerinin dahil edilmesi.
- [ ] **21A.3** — `app.module.ts` içine BullMQ Redis konfigürasyonunun global olarak tanıtılması.

### 21B — Yeni Worker'ların (Kuyrukların) Yazılması
- [ ] **21B.1** — `WhatsappQueue`: Yeni misafir veya rezervasyon onay mesajları için olan uzun süren WhatsApp API isteklerini taşıyan kuyruk sınıfının (Consumer/Processor) tasarlanması.
- [ ] **21B.2** — `TranslationQueue`: Yeni Guest Request oluşturulduğunda metinlerin AI (LLM) tarafından çevrilmesi işlemlerini yapan asenkron task'ın oluşturulması.
- [ ] **21B.3** — `ReportExportQueue`: İleride yapılacak olan PDF veya Excel toplu veri çıktı işlemlerinin arka plana paslanıp, bittiğinde kullanıcıya bildirim atacak yapının kurgulanması.

### 21C — Sistemin Kuyruklara Bağlanması (Refactor)
- [ ] **21C.1** — Mevcut `GuestRequestsService` ve `GuestsService` içerisindeki blocking (bekleten) await'li `this.translationService.translate(...)` ve `this.whatsappService.send(...)` işlemlerinin ilgili `this.whatsappQueue.add(...)` metodlarıyla değiştirilmesi.

### 21D — Queue Monitörü (Bull-Board)
- [ ] **21D.1** — Arka planda hangi task'ın fail olduğu (başarısız), hangisinin başarılı bittiği veya sırada beklediğini görebilmek adına NestJS üzerine açık kaynaklı `@bull-board/nestjs` arayüzünün (örneğin `/admin/queues` adresinde) entegre edilmesi.

---

## Faz 22 — Ön Bellekleme (Caching Strategy - Redis)

> **Amaç:** Çok sık okunan ancak az değişen verileri (Menüler, Restoran Listesi, Otel Ayarları, Translation Cache) veritabanına sorgulamadan milisaniyeler (RAM) düzeyinde okumak.
> **Tahmini Süre:** ~1.5 gün

### Nasıl Yapılacak? (Mimari Yaklaşım)
1. **Cache Layer Installation:** Faz 21'de kurulan Redis kullanılarak `@nestjs/cache-manager` kurulacak.
2. **Global & Custom Interceptors:** Restoran menüsü gibi sık GET yapılan endpoint'ler süreli (örn: 10 dakika) Cache Interceptor ile sarılacak.
3. **Cache Invalidation (Silme):** Bir restoran admini yeni menü öğesi (POST) oluşturduğunda, Redis'teki ilgili `/api/restaurants` cache'i manuel invalidate (temizleme) edilecek.

### 22A — Global / Local Önbellek Yönetimi
- [ ] **22A.1** — Backend'e `cache-manager` ve `cache-manager-redis-yet` paketlerinin kurulması.
- [ ] **22A.2** — `MenuController` ve `CompanyController` içindeki yoğun okuma gerektiren `GET` işlemlerine statik veya TTL'i ayarlanabilir Cache Interceptor eklenmesi.
- [ ] **22A.3** — Aynı talebin (kelime/cümlenin) Gemini'a defalarca gönderilmesini engellemek için `TranslationService` içine AI cevaplarının Redis'te (veya Memory'de) saklanıp tekrar okunması.

---

## Faz 23 — Güvenlik Sıkılaştırma ve Rate Limiting (Kaba Kuvvet Koruması)

> **Amaç:** Herkese açık endpoint'lerin (Misafir Girişi, Rezervasyon Formu, Dosya Yükleme vb.) spam veya DDos, Brute-Force ataklarına karşı korunması, şifrelenmesi.
> **Tahmini Süre:** ~1 gün

### Nasıl Yapılacak? (Mimari Yaklaşım)
1. **Rate Limiter (Throttler):** Public `/auth/guest/login` endpoint'ine 1 dakikada 5 kereden fazla yanlış giren IP'nin bloklanması gibi savunma stratejilerinin uygulanması.
2. **Helmet & Security Headers:** NestJS tarafında XSS, Clickjacking gibi ataklara karşı sunucu paket başlıklarının (headers) şifrelenmesi/kapatılması.
3. **Data Validation:** Yüklenen dosyaların `.php, .exe, .sh` gibi zararlı kod olup olmadığının detaylı FileInterceptor / Magic Byte analizi yapılması aşaması.

### 23A — Güvenlik Aktifleştirmesi
- [ ] **23A.1** — NestJS'e `@nestjs/throttler` kütüphanesinin eklenmesi (Rate Limit) ve Auth servislerine entegre edilmesi.
- [ ] **23A.2** — `main.ts` içinde `helmet()` paketinin aktifleştirilmesi.
- [ ] **23A.3** — API'daki Request payload (JSON) boyut limitinin (DOS engellemesi için) örn: `1mb` olarak sınırlandırılması.
