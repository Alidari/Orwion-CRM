# Faz 0-10 — Core Migration (Tamamlandı)

Bu fazlar Python FastAPI → NestJS + PostgreSQL + Prisma geçişini ve temel modüllerin
kurulumunu kapsar. Tümü ✅ tamamlanmıştır.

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