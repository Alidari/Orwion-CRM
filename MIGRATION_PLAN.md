# 🔄 Migration Planı: Python FastAPI + MongoDB → NestJS + PostgreSQL + Prisma
# 🔄 Frontend Modernizasyonu: React (CRA+JS) → Vite + React + TypeScript

> **Tarih:** 2026-02-11  
> **Mevcut Stack:** Python FastAPI + MongoDB + React (CRA)  
> **Hedef Stack:** NestJS + PostgreSQL + Prisma ORM + Vite + React + TypeScript  
> **Tahmini Toplam Süre:** ~10–14 gün (tam zamanlı)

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
- [Hedef Dosya Yapısı](#hedef-dosya-yapısı)
- [Ortam Değişkenleri](#ortam-değişkenleri)
- [Riskler & Dikkat Edilecekler](#riskler--dikkat-edilecekler)

---

## Faz 0 — Proje Kurulumu (Backend)

> **Amaç:** NestJS projesini oluştur, Prisma'yı kur, PostgreSQL bağlantısını yap.  
> **Tahmini Süre:** ~2 saat

### Yapılacaklar

- [ ] **0.1** — `backend/` klasörünü `backend-python/` olarak yeniden adlandır (yedek)
- [ ] **0.2** — Yeni NestJS projesi oluştur:
  ```bash
  npx -y @nestjs/cli new backend --package-manager yarn --language typescript
  ```
- [ ] **0.3** — Gerekli NestJS paketlerini yükle:
  ```bash
  cd backend
  # Prisma
  yarn add prisma @prisma/client
  yarn add -D prisma

  # Auth
  yarn add @nestjs/jwt @nestjs/passport passport passport-jwt bcrypt
  yarn add -D @types/passport-jwt @types/bcrypt

  # Validation
  yarn add class-validator class-transformer

  # Config
  yarn add @nestjs/config

  # Swagger (API Docs)
  yarn add @nestjs/swagger

  # File Upload
  yarn add @nestjs/platform-express multer
  yarn add -D @types/multer

  # HTTP (WhatsApp, Google API çağrıları)
  yarn add @nestjs/axios axios
  ```
- [ ] **0.4** — Prisma'yı initialize et:
  ```bash
  npx prisma init
  ```
- [ ] **0.5** — `.env` dosyasını yapılandır:
  ```env
  DATABASE_URL="postgresql://user:password@localhost:5432/orwion_crm?schema=public"
  JWT_SECRET="orwion-super-secret-key-2024"
  JWT_EXPIRATION="24h"
  ```
- [ ] **0.6** — PostgreSQL veritabanını oluştur:
  ```bash
  createdb orwion_crm
  ```
- [ ] **0.7** — `tsconfig.json` strict modu aktif et
- [ ] **0.8** — ESLint + Prettier konfigürasyonunu ayarla
- [ ] **0.9** — `backend/` proje kök dosyası temizliği (gereksiz dosyaları sil)

### Kabul Kriteri
- `yarn start:dev` ile NestJS çalışıyor
- `GET /` endpoint'i "Hello World" dönüyor
- Prisma PostgreSQL'e bağlanabiliyor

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
- `npm start` ile Vite dev server 1 saniyenin altında açılıyor.
- Build işlemi hatasız tamamlanıyor.
- TypeScript hataları (en azından kritik olanlar) temizlendi.

---

## Faz 1 — Veritabanı Şeması (Prisma)

> **Amaç:** Tüm veri modellerini Prisma schema'da tanımla, ilk migration'ı çalıştır.  
> **Tahmini Süre:** ~3 saat

### Yapılacaklar

- [ ] **1.1** — `prisma/schema.prisma` dosyasını oluştur. Aşağıdaki modeller tanımlanacak:

#### Enum'lar
```
UserRole        : admin, customer, technician
AssetCategory   : network, software, low_voltage, other
TicketStatus    : pending, assigned, in_progress, completed, cancelled
Priority        : low, medium, high, urgent
ProposalStatus  : draft, sent, approved, rejected, expired
ServiceFormStatus : draft, signed
Department      : technical, front_desk, kitchen, housekeeping, management, other
RequestStatus   : pending, in_progress, resolved, cancelled
RequestSource   : manual, whatsapp, phone, email
DeviceType      : pc, laptop, printer, scanner, server, network, other
MenuCategory    : starter, main, dessert, drink
ReservationStatus : pending, confirmed, cancelled, completed
```

#### Modeller & İlişkiler
```
User ──────────── 1:N ──── Ticket (created_by)
User ──────────── 1:N ──── Ticket (assigned_to)
User ──────────── 1:N ──── ServiceForm (technician)
User ──────────── 1:N ──── Notification
User ──────────── 1:N ──── GuestRequest (assigned_to)
User ──────────── N:1 ──── Company

Company ────────── 1:N ──── Asset
Company ────────── 1:N ──── Ticket
Company ────────── 1:N ──── Proposal
Company ────────── 1:N ──── InventoryItem
Company ────────── 1:N ──── ServiceForm

Asset ──────────── 1:N ──── Ticket

Ticket ─────────── 1:N ──── ServiceForm

Proposal ───────── N:1 ──── Company
```

- [ ] **1.2** — İlk migration'ı oluştur ve çalıştır:
  ```bash
  npx prisma migrate dev --name init
  ```
- [ ] **1.3** — Prisma Client'ı generate et:
  ```bash
  npx prisma generate
  ```
- [ ] **1.4** — `PrismaService` oluştur (`src/prisma/prisma.service.ts`):
  - `OnModuleInit` ile bağlantıyı aç
  - `OnModuleDestroy` ile bağlantıyı kapat
- [ ] **1.5** — `PrismaModule` oluştur (global modül olarak):
  ```typescript
  @Global()
  @Module({
    providers: [PrismaService],
    exports: [PrismaService],
  })
  export class PrismaModule {}
  ```
- [ ] **1.6** — Seed script oluştur (`prisma/seed.ts`):
  - Default admin kullanıcısı oluştur
  - Test verileri (isteğe bağlı)

### Kabul Kriteri
- `npx prisma migrate dev` başarılı çalışıyor
- PostgreSQL'de tüm tablolar oluşmuş
- `npx prisma studio` ile tablolar görülebiliyor
- FK constraint'ler aktif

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

- [ ] **2.1** — `AuthModule` oluştur (`nest g module auth`)
- [ ] **2.2** — DTO'ları tanımla (class-validator ile):
  - `RegisterDto`: email (@IsEmail), password (@MinLength(6)), name, role, companyId?, phone?
  - `LoginDto`: email, password
  - `UserResponseDto`: şifre hariç kullanıcı bilgileri
  - `TokenResponseDto`: access_token, token_type, user
- [ ] **2.3** — `AuthService` implement et:
  - `register()`: Kullanıcı oluştur, şifre hash'le (bcrypt), JWT dön
  - `login()`: Email/şifre doğrula, JWT dön
  - `validateUser()`: Token'dan kullanıcı bilgisi çek
- [ ] **2.4** — `JwtStrategy` implement et (Passport):
  - Token'dan `sub` (userId) çıkar
  - Prisma ile kullanıcıyı bul
  - Request'e `user` ekle
- [ ] **2.5** — Guard'ları implement et:
  - `JwtAuthGuard`: Token doğrulama
  - `RolesGuard`: `@Roles('admin')` dekoratörü ile rol kontrolü
- [ ] **2.6** — `@CurrentUser()` custom decorator oluştur
- [ ] **2.7** — `AuthController` endpoint'lerini implement et:
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `GET /api/auth/me` (JwtAuthGuard ile korumalı)
- [ ] **2.8** — Swagger dekoratörleri ekle (@ApiTags, @ApiOperation, @ApiBearerAuth)

### Endpoint Eşleştirme (Eski → Yeni)
| Eski (Python) | Yeni (NestJS) | Notlar |
|---|---|---|
| `POST /api/auth/register` | `POST /api/auth/register` | Aynı |
| `POST /api/auth/login` | `POST /api/auth/login` | Aynı |
| `GET /api/auth/me` | `GET /api/auth/me` | Aynı |

### Kabul Kriteri
- Kayıt ve giriş çalışıyor
- JWT token ile korumalı endpoint'ler erişilebilir
- Geçersiz token → 401
- Yetersiz rol → 403
- Swagger'da auth endpoint'leri görünüyor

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

- [ ] **3A.1** — `CompaniesModule` scaffolding (`nest g resource companies`)
- [ ] **3A.2** — DTO'ları tanımla:
  - `CreateCompanyDto`: name, address?, phone?, email?, taxNumber?, contactPerson?
  - `UpdateCompanyDto`: PartialType(CreateCompanyDto)
- [ ] **3A.3** — `CompaniesService` implement et:
  - `create()`, `findAll()`, `findOne()`, `update()`, `remove()`
  - `findAll()`: Customer ise sadece kendi şirketini görsün
- [ ] **3A.4** — `CompaniesController` implement et:
  - `POST /api/companies` — @Roles('admin')
  - `GET /api/companies` — @JwtAuthGuard
  - `GET /api/companies/:id` — @JwtAuthGuard
  - `PUT /api/companies/:id` — @Roles('admin')
  - `DELETE /api/companies/:id` — @Roles('admin')

### 3B — Users Modülü

- [ ] **3B.1** — `UsersModule` scaffolding
- [ ] **3B.2** — `UsersService` implement et:
  - `findAll()`: Tüm kullanıcılar (şifre hariç)
  - `findTechnicians()`: Sadece teknisyenler
  - `create()`: Admin tarafından kullanıcı oluşturma
  - `remove()`: Kullanıcı silme
- [ ] **3B.3** — `UsersController` implement et:
  - `GET /api/users` — @Roles('admin')
  - `GET /api/users/technicians` — @Roles('admin', 'technician')
  - `POST /api/users/create` — @Roles('admin')
  - `DELETE /api/users/:id` — @Roles('admin')

### 3C — Assets Modülü

- [ ] **3C.1** — `AssetsModule` scaffolding
- [ ] **3C.2** — DTO'ları tanımla:
  - `CreateAssetDto`: name, serialNumber, category, companyId, installationDate, warrantyMonths, description?, barcode?
- [ ] **3C.3** — `AssetsService` implement et:
  - `create()`: Garanti bitiş tarihi otomatik hesaplanacak
  - `findAll()`: Filtreleme (companyId, category, status) + company name include
  - `findOne()`: İlişkili company bilgisiyle
  - `update()`: Garanti bilgilerini yeniden hesapla
  - `remove()`
  - `calculateWarrantyEnd()`: Helper method
  - `getAssetStatus()`: active / warranty_expiring / warranty_expired
- [ ] **3C.4** — `AssetsController` implement et:
  - CRUD endpointleri, filtreleme query params ile

### Kabul Kriteri
- Tüm CRUD operasyonları çalışıyor
- Rol bazlı erişim kontrolleri aktif
- İlişkili veriler (company name) otomatik dahil ediliyor
- Asset garanti durumu doğru hesaplanıyor

---

## Faz 4 — İş Mantığı Modülleri

> **Amaç:** Tickets, Proposals, Service Forms, Notifications modüllerini implement et  
> **Tahmini Süre:** ~6 saat  
> **Mevcut Kaynak:** `server.py` satır 609–1077

### 4A — Notifications Modülü (önce bu, diğerleri buna bağımlı)

- [ ] **4A.1** — `NotificationsModule` scaffolding
- [ ] **4A.2** — `NotificationsService`:
  - `create()`: Bildirim oluştur (diğer servisler tarafından çağrılacak)
  - `findAllForUser()`: Kullanıcının bildirimleri
  - `markRead()`: Tekil okundu
  - `markAllRead()`: Toplu okundu
- [ ] **4A.3** — `NotificationsController`:
  - `GET /api/notifications`
  - `PUT /api/notifications/:id/read`
  - `PUT /api/notifications/read-all`

### 4B — Tickets Modülü

- [ ] **4B.1** — `TicketsModule` scaffolding
- [ ] **4B.2** — DTO'ları tanımla:
  - `CreateTicketDto`: title, description, assetId?, companyId, priority, attachments?
  - `UpdateTicketDto`: status?, assignedTo?, resolutionNotes?, priority?
- [ ] **4B.3** — `TicketsService`:
  - `create()`: Ticket oluştur + bildirim gönder
  - `findAll()`: Rol bazlı filtreleme + Prisma include (company, creator, assignee, asset)
  - `findOne()`: Tüm ilişkileriyle birlikte
  - `update()`: Status değişikliğinde bildirim gönder
  - `remove()`
- [ ] **4B.4** — `TicketsController`:
  - Filtreleme: status, companyId, assignedTo (query params)
  - Rol bazlı veri erişimi (customer: kendi şirketi, technician: atanan ticketlar)

### 4C — Service Forms Modülü

- [ ] **4C.1** — `ServiceFormsModule` scaffolding
- [ ] **4C.2** — DTO'ları tanımla:
  - `CreateServiceFormDto`: ticketId, workDescription, partsUsed?, laborHours, customerSignature?, technicianNotes?
- [ ] **4C.3** — `ServiceFormsService`:
  - `create()`: Form oluştur, imza varsa ticket'ı "completed" yap
  - `findAll()`: Filtreleme (companyId, ticketId) + include
  - `sign()`: Müşteri imzası ekle, ticket'ı tamamla
- [ ] **4C.4** — `ServiceFormsController`:
  - `POST /api/service-forms`
  - `GET /api/service-forms`
  - `PUT /api/service-forms/:id/sign`

### 4D — Proposals Modülü

- [ ] **4D.1** — `ProposalsModule` scaffolding
- [ ] **4D.2** — DTO'ları tanımla:
  - `CreateProposalDto`: title, companyId, lineItems (JSON), discountPercent, taxPercent, notes?, validUntil?
  - `UpdateProposalDto`: status?, notes?
- [ ] **4D.3** — `ProposalsService`:
  - `create()`: Ara toplam, indirim, KDV, toplam otomatik hesapla
  - `findAll()`: Filtreleme + include (company, creator)
  - `findOne()`
  - `update()`: Status değişikliğinde ilgili bildirimleri gönder
  - `remove()`
  - `calculateTotals()`: Private helper — line_items'dan toplam hesapla
- [ ] **4D.4** — `ProposalsController`:
  - Filtreleme: status, companyId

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
- [ ] **5A.2** — `WhatsappService`:
  - `sendMessage(to: string, message: string)`: Meta veya Twilio'dan gönder
  - `sendViaMeta()`: Meta Cloud API ile gönderim
  - `sendViaTwilio()`: Twilio ile gönderim
  - `formatPhoneNumber()`: E.164 format
  - Config: `USE_META_API` flag'ine göre provider seçimi

### 5B — Translation Servisi (AI Çeviri)

- [ ] **5B.1** — `src/integrations/llm/` klasörü oluştur:
  ```
  src/integrations/llm/
  ├── llm.module.ts
  └── translation.service.ts    # AI çeviri
  ```
- [ ] **5B.2** — `TranslationService`:
  - `translateToTurkish(message: string)`: Mesajı Türkçeye çevir
  - Emergent LLM veya OpenAI API kullanımı
  - Dil algılama

### 5C — Guest Requests Modülü (CRM Ana Modül)

- [ ] **5C.1** — `CrmModule` scaffolding:
  ```
  src/crm/
  ├── crm.module.ts
  ├── guest-requests/
  │   ├── guest-requests.controller.ts
  │   ├── guest-requests.service.ts
  │   └── dto/
  │       ├── create-guest-request.dto.ts
  │       └── update-guest-request.dto.ts
  └── stats/
      ├── crm-stats.controller.ts
      └── crm-stats.service.ts
  ```
- [ ] **5C.2** — DTO'ları tanımla:
  - `CreateGuestRequestDto`: guestName, roomNumber, guestPhone?, originalMessage, department, priority, source, notes?
  - `UpdateGuestRequestDto`: status?, assignedTo?, resolutionNotes?, department?, priority?
- [ ] **5C.3** — `GuestRequestsService`:
  - `create()`:
    1. Talep oluştur
    2. AI ile Türkçeye çevir (Background)
    3. Misafire WhatsApp bildirimi gönder (Background)
  - `findAll()`: Filtreleme (status, department, priority, dateFrom, dateTo)
  - `findOne()`: İlişkili verilerle
  - `update()`:
    1. Status güncelle
    2. Çözüldüyse `resolvedAt` kaydet
    3. Misafire WhatsApp ile bilgi ver (Background)
  - `remove()`
- [ ] **5C.4** — `CrmStatsService`:
  - `getStats(period)`: Günlük/haftalık/aylık istatistikler
  - PostgreSQL aggregate sorguları (COUNT, AVG, GROUP BY)
- [ ] **5C.5** — `POST /api/crm/translate` endpoint'i (manuel çeviri)

### 5D — Guests Modülü

- [ ] **5D.1** — Guests modülü:
  ```
  src/crm/guests/
  ├── guests.controller.ts
  ├── guests.service.ts
  └── dto/
      └── create-guest.dto.ts
  ```
- [ ] **5D.2** — `GuestsService`:
  - `findAll()`: Misafir listesi
  - `create()`: Misafir oluştur + hoş geldiniz WhatsApp mesajı
  - `sendWelcome()`: Hoş geldiniz mesajını tekrar gönder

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

- [ ] **6A.1** — `BarStockModule` scaffolding:
  ```
  src/bar-stock/
  ├── bar-stock.module.ts
  ├── bar-stock.controller.ts
  ├── bar-stock.service.ts
  └── dto/
      └── save-bar-stock.dto.ts
  ```
- [ ] **6A.2** — `BarStockService`:
  - `findByDate(barId, date)`: Belirli tarihteki stok
  - `save(barId, data)`: upsert (yoksa oluştur, varsa güncelle)
  - `export(barId, date, format)`: Excel export
- [ ] **6A.3** — Controller:
  - `GET /api/bar/:barId/stock?date=YYYY-MM-DD`
  - `POST /api/bar/:barId/stock`
  - `GET /api/bar/:barId/stock/export?date=...&format=xlsx`

### 6B — Reservations Modülü

- [ ] **6B.1** — `ReservationsModule` scaffolding:
  ```
  src/reservations/
  ├── reservations.module.ts
  ├── reservations.controller.ts
  ├── reservations.service.ts
  └── dto/
      ├── create-reservation.dto.ts
      └── update-reservation.dto.ts
  ```
- [ ] **6B.2** — `ReservationsService`:
  - `findAll(date?)`: Tarihe göre filtreleme
  - `create()`: Rezervasyon oluştur + WhatsApp onay mesajı
  - `update()`: Status güncelleme
  - `remove()`
- [ ] **6B.3** — Restoran sabitleri: Pruva, Filika, Italian

### 6C — Reviews Modülü

- [ ] **6C.1** — `ReviewsModule` scaffolding:
  ```
  src/reviews/
  ├── reviews.module.ts
  ├── reviews.controller.ts
  ├── reviews.service.ts
  └── dto/
      └── create-review.dto.ts
  ```
- [ ] **6C.2** — `ReviewsService`:
  - `findAll(platform?)`: Platform bazlı filtreleme + istatistikler
  - `create()`: Manuel yorum ekleme
  - `fetchGoogleReviews()`: Google Places API'den çekme
- [ ] **6C.3** — Google Places entegrasyonu:
  ```
  src/integrations/google-places/
  ├── google-places.module.ts
  └── google-places.service.ts
  ```

### 6D — Menu Modülü

- [ ] **6D.1** — `MenuModule` scaffolding:
  ```
  src/menu/
  ├── menu.module.ts
  ├── menu.controller.ts
  ├── menu.service.ts
  └── dto/
      └── create-menu-item.dto.ts
  ```
- [ ] **6D.2** — `MenuService`:
  - `getRestaurants()`: Tüm restoranlar ve menüleri
  - `getMenu(restaurantId)`: Belirli restoran menüsü
  - `addItem()`, `updateItem()`, `removeItem()`
  - `uploadImage()`: Menü görseli yükleme

### Kabul Kriteri
- Bar stok kayıt ve geri yükleme çalışıyor
- Rezervasyon oluşturunca WhatsApp bildirimi gidiyor
- Google yorumları çekilebiliyor
- Menü CRUD çalışıyor, görsel yükleme dahil

---

## Faz 7 — Dashboard, Dosya Yükleme & Ortak Servisler

> **Amaç:** Dashboard istatistikleri, dosya upload, health check  
> **Tahmini Süre:** ~2 saat  
> **Mevcut Kaynak:** `server.py` satır 1013–1077

### 7A — Dashboard Modülü

- [ ] **7A.1** — `DashboardModule` scaffolding
- [ ] **7A.2** — `DashboardService.getStats()`:
  - PostgreSQL aggregate sorguları:
    ```sql
    SELECT
      COUNT(*) FILTER (WHERE status = 'pending') as pending_tickets,
      COUNT(*) FILTER (WHERE status IN ('assigned','in_progress')) as active_tickets,
      COUNT(*) FILTER (WHERE status = 'completed') as completed_tickets
    FROM tickets;
    ```
  - Prisma raw query veya groupBy kullanımı
- [ ] **7A.3** — `GET /api/dashboard/stats`

### 7B — File Upload Modülü

- [ ] **7B.1** — `UploadModule` scaffolding
- [ ] **7B.2** — Multer konfigürasyonu (dosya boyutu, tip limiti)
- [ ] **7B.3** — `POST /api/upload` — Dosya yükleme
- [ ] **7B.4** — `GET /api/files/:id` — Dosya indirme (static serve)

### 7C — Inventory (KVKK) Modülü

- [ ] **7C.1** — `InventoryModule` scaffolding
- [ ] **7C.2** — CRUD servis & controller
- [ ] **7C.3** — Filtreleme: companyId, deviceType

### 7D — Health Check

- [ ] **7D.1** — `GET /api/health` endpoint'i

### 7E — CORS & Global Yapılandırma

- [ ] **7E.1** — `main.ts`'de CORS, global pipes, Swagger setup:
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

## Faz 8 — Veri Migrasyonu (MongoDB → PostgreSQL)

> **Amaç:** Mevcut MongoDB verilerini PostgreSQL'e taşı  
> **Tahmini Süre:** ~3 saat

### Yapılacaklar

- [ ] **8.1** — Migration script oluştur (`scripts/migrate-data.ts`):
  ```
  scripts/
  ├── migrate-data.ts           # Ana migration scripti
  ├── migrate-users.ts          # Kullanıcıları taşı
  ├── migrate-companies.ts      # Şirketleri taşı
  ├── migrate-assets.ts         # Varlıkları taşı
  ├── migrate-tickets.ts        # Ticket'ları taşı
  └── ...
  ```
- [ ] **8.2** — Migration sırası (FK bağımlılıklarına göre):
  1. `companies` (bağımlılığı yok)
  2. `users` (companies'a bağımlı)
  3. `assets` (companies'a bağımlı)
  4. `tickets` (companies, users, assets'a bağımlı)
  5. `service_forms` (tickets, companies, users'a bağımlı)
  6. `proposals` (companies, users'a bağımlı)
  7. `notifications` (users'a bağımlı)
  8. `inventory_items` (companies'a bağımlı)
  9. `guest_requests` (users'a bağımlı)
  10. `guests` (bağımsız)
  11. `bar_stock` (bağımsız)
  12. `reservations` (bağımsız)
  13. `reviews` (bağımsız)
  14. `menu_items` (bağımsız)
- [ ] **8.3** — Her tablo için:
  - MongoDB'den oku
  - UUID'leri koru (mevcut ID'ler korunacak)
  - Tarih formatlarını DateTime'a dönüştür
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
| 0 | Proje Kurulumu (Backend) | ⬜ Bekliyor | — |
| 0.5 | Frontend Modernizasyonu | ⬜ Bekliyor | — |
| 1 | Veritabanı Şeması | ⬜ Bekliyor | — |
| 2 | Auth Modülü | ⬜ Bekliyor | — |
| 3 | Temel CRUD | ⬜ Bekliyor | — |
| 4 | İş Mantığı | ⬜ Bekliyor | — |
| 5 | Otel CRM | ⬜ Bekliyor | — |
| 6 | Otel Operasyon | ⬜ Bekliyor | — |
| 7 | Dashboard & Upload | ⬜ Bekliyor | — |
| 8 | Veri Migrasyonu | ⬜ Bekliyor | — |
| 9 | API Entegrasyonu | ⬜ Bekliyor | — |
| 10 | Test & Deploy | ⬜ Bekliyor | — |
