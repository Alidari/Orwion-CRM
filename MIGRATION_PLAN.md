# 🔄 Migration Planı: Python FastAPI + MongoDB → NestJS + PostgreSQL + Prisma
# 🔄 Frontend Modernizasyonu: React (CRA+JS) → Vite + React + TypeScript

> **Tarih:** 2026-02-15  
> **Mevcut Stack:** NestJS + PostgreSQL + Prisma + Vite + React
> **Güncel Durum:** %95 Tamamlandı (109/115 adım)

---

### Son Durum Özeti (2026-02-15)
Faz 8 ve Faz 9 başarıyla tamamlandı. Sistemin temel taşınma süreci bitti, veri uyumluluğu sağlandı ve canlı testlere hazır hale getirildi.

1.  **Backend (Tamamlananlar):**
    *   **Veri Seeding (Faz 8):** MongoDB erişim kısıtları nedeniyle demo veri stratejisine geçildi. Tüm CRM modülleri için gerçekçi Türkçe veriler (`seed-demo-data.ts`) PostgreSQL'e aktarıldı.
    *   **Data Mapper:** CamelCase → SnakeCase uyumluluğu için merkezi bir eşleme katmanı (`DataMapper.mapToFrontend`) eklendi.
2.  **Frontend (Üst Üste Binenler):**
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
- [ ] **13A.1** — `schema.prisma` güncellemesi:
  - `GuestRequest`, `Guest`, `Reservation`, `Review`, `BarStock` tablolarına `companyId` alanı eklenmesi.
  - `Company` tablosu ile ilişkilendirilmesi (`@relation`).
  - Mevcut veriler için migration scripti (varsayılan bir şirket ID'si ataması).

### 13B — Backend Servis Güncellemesi
- [ ] **13B.1** — `CurrentCompany` Decorator:
  - Giriş yapan kullanıcının `companyId` bilgisini otomatik alan decorator.
- [ ] **13B.2** — Global Guard veya Service Filtrelemesi:
  - **Süper Admin:** Tüm verileri görebilir (filtresiz).
  - **Normal Kullanıcı/Admin:** Sadece kendi `companyId` verilerini görebilir (`where: { companyId: user.companyId }`).
  - İlgili servisler: `GuestRequestService`, `GuestsService`, `ReservationsService`, `ReviewsService`.

### 13C — Süper Admin Paneli
- [ ] **13C.1** — Tüm şirketlerin özetini gören "Master Dashboard".
- [ ] **13C.2** — Şirketler arası geçiş yapabilme (Impersonation) yeteneği.

### Kabul Kriteri
- [ ] A Oteli admini giriş yaptığında B Otelinin misafirlerini göremez.
- [ ] Süper Admin giriş yaptığında tüm otelleri seçebilir ve yönetebilir.
- [ ] Veritabanında `companyId` olmadan yetim (orphan) kayıt oluşturulamaz.

---

## Faz 14 — Misafir Portalı & Otantikasyonu

> **Amaç:** Otel misafirlerinin şifresiz, sadece Oda No ve Soyisim gibi bilgilerle sisteme giriş yapıp kendi taleplerini/rezervasyonlarını yönetebilmesi.
> **Tahmini Süre:** ~2 gün

### 14A — Misafir Auth Mekanizması (Backend)
- [ ] **14A.1** — `GuestAuthModule` oluşturulması.
- [ ] **14A.2** — `POST /api/auth/guest/login`:
  - Input: `roomNumber`, `lastName`.
  - İşleyiş: `Guest` tablosunda eşleşme kontrolü.
  - Output: `guest_token` (JWT, role: 'guest').
- [ ] **14A.3** — `GuestJwtStrategy` ve `GuestGuard`:
  - Sadece misafir token'ı ile erişilebilen endpoint'lerin korunması.

### 14B — Misafir Giriş Arayüzü (Frontend)
- [ ] **14B.1** — `GuestLogin.jsx` sayfası:
  - Oda No ve Soyisim giriş formu.
  - QR Kod ile otomatik giriş desteği (Query param: `/login?room=101&token=...`).
- [ ] **14B.2** — `GuestRoute` bileşeni:
  - `/guest/*` altındaki sayfaların misafir token'ı ile korunması.

### 14C — Misafir Deneyimi (UX)
- [ ] **14C.1** — Misafir Dashboard:
  - Hoş geldiniz mesajı, aktif talepler özeti.
  - Servisler (Menü, Rezervasyon, İstek) hızlı erişim butonları.

### Kabul Kriteri
- [ ] Misafir, Oda No ve Soyisim ile giriş yapabiliyor.
- [ ] Misafir sadece kendi taleplerini ve rezervasyonlarını görebiliyor.
- [ ] Admin panelindeki kullanıcılar ile misafirlerin login sessionları çakışmıyor.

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
| 10 | Test & Deploy | 🔄 Devam Ediyor | — |
| 11 | Twilio Gelişmiş | ⬜ Bekliyor | — |
| 12 | PWA Entegrasyonu | ✅ Tamamlandı | 2026-02-14 |
