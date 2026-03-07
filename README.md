# 🏨 Orwion CRM — Otel & IT Danışmanlık Yönetim Platformu

Orwion Teknoloji tarafından geliştirilen, otel operasyonları ve IT danışmanlık hizmetlerini tek çatı altında yöneten full-stack bir CRM uygulamasıdır.

---

## 📁 Proje Yapısı

```
CRM/
├── backend/                    # Python FastAPI Backend
│   ├── server.py               # Tek dosyalık monolitik API (2100+ satır)
│   ├── requirements.txt        # Python bağımlılıkları
│   ├── tests/                  # Backend testleri
│   └── .env                    # Ortam değişkenleri (gitignore)
├── frontend/                   # React SPA Frontend
│   ├── src/
│   │   ├── App.js              # Ana uygulama & routing
│   │   ├── components/
│   │   │   ├── Layout.jsx      # Sidebar + header layout
│   │   │   └── ui/             # 46 adet Radix UI bileşeni (shadcn/ui)
│   │   ├── pages/              # 20 sayfa bileşeni
│   │   ├── context/            # AuthContext (React Context)
│   │   ├── hooks/              # use-toast custom hook
│   │   └── lib/
│   │       ├── api.js          # Axios API client & endpoint tanımları
│   │       └── utils.js        # Yardımcı fonksiyonlar
│   ├── package.json            # Node bağımlılıkları (yarn)
│   ├── tailwind.config.js      # Tailwind CSS konfigürasyonu
│   └── craco.config.js         # CRA (Create React App) override
├── design_guidelines.json      # Tasarım kuralları
├── backend_test.py             # Entegrasyon testleri
└── tests/                      # Ek test dosyaları
```

---

## ⚙️ Backend

### Teknoloji Yığını

| Teknoloji | Versiyon | Açıklama |
|-----------|----------|----------|
| **FastAPI** | 0.110.1 | Async Python web framework |
| **Motor** | 3.3.1 | Async MongoDB driver |
| **PyMongo** | 4.5.0 | MongoDB driver |
| **Pydantic** | ≥ 2.6.4 | Veri doğrulama & serialization |
| **PyJWT** | ≥ 2.10.1 | JWT token yönetimi |
| **bcrypt** | 4.1.3 | Şifre hashing |
| **httpx** | — | Async HTTP client |
| **Twilio** | — | WhatsApp SMS entegrasyonu |
| **emergentintegrations** | 0.1.0 | AI/LLM çeviri servisi |

### API Modülleri

Backend tek bir `server.py` dosyasında monolitik olarak yapılandırılmıştır. Modüller şu şekilde ayrılmıştır:

#### 🔐 Auth (Kimlik Doğrulama)
- `POST /api/auth/register` — Kullanıcı kaydı
- `POST /api/auth/login` — Giriş ve JWT token alma
- `GET  /api/auth/me` — Mevcut kullanıcı bilgisi

**Roller:** `admin`, `customer`, `technician`  
**Token:** JWT, 24 saat geçerlilik süresi

#### 🏢 Şirket Yönetimi (Companies)
- `CRUD /api/companies` — Şirket oluşturma, listeleme, güncelleme, silme
- Alanlar: isim, adres, telefon, e-posta, vergi no, iletişim kişisi

#### 👥 Kullanıcı Yönetimi (Users)
- `GET  /api/users` — Tüm kullanıcılar (admin)
- `GET  /api/users/technicians` — Teknisyen listesi
- `POST /api/users/create` — Kullanıcı oluşturma (admin)
- `DELETE /api/users/{id}` — Kullanıcı silme

#### 🖥️ Varlık/Ekipman Yönetimi (Assets)
- `CRUD /api/assets` — IT ekipmanları yönetimi
- Kategoriler: `network`, `software`, `low_voltage`, `other`
- Garanti süresi takibi ve otomatik durum hesaplama (`active`, `warranty_expiring`, `warranty_expired`)
- Barkod desteği

#### 🎫 Servis Talepleri (Tickets)
- `CRUD /api/tickets` — Destek talebi yönetimi
- Durumlar: `pending` → `assigned` → `in_progress` → `completed` / `cancelled`
- Öncelikler: `low`, `medium`, `high`, `urgent`
- Otomatik bildirim sistemi

#### 📋 Servis Formları (Service Forms)
- `POST /api/service-forms` — Servis formu oluşturma
- `GET  /api/service-forms` — Listeleme
- `PUT  /api/service-forms/{id}/sign` — Müşteri imzası
- Kapanışta ticket otomatik tamamlanma

#### 💰 Teklifler (Proposals)
- `CRUD /api/proposals` — Teklif yönetimi
- Kalem bazlı fiyatlandırma (ürün, işçilik, hizmet)
- KDV, indirim hesaplamaları
- Durumlar: `draft`, `sent`, `approved`, `rejected`, `expired`

#### 🔔 Bildirimler (Notifications)
- `GET  /api/notifications` — Bildirimleri listeleme
- `PUT  /api/notifications/{id}/read` — Okundu işaretleme
- `PUT  /api/notifications/read-all` — Tümünü okundu yap

#### 📊 Dashboard
- `GET  /api/dashboard/stats` — İstatistikler (ticket, asset, proposal, gelir)

#### 📤 Dosya Yükleme (File Upload)
- `POST /api/upload` — Dosya yükleme
- `GET  /api/files/{id}` — Dosya indirme

#### 🗄️ KVKK Envanter (Inventory)
- `CRUD /api/inventory` — IT envanter yönetimi
- Cihaz tipleri: `pc`, `laptop`, `printer`, `scanner`, `server`, `network`, `other`
- MAC adresi, IP adresi, kullanıcı bilgileri

#### 🏨 CRM — Otel Misafir Talepleri (Guest Requests)
- `CRUD /api/crm/requests` — Misafir talep yönetimi
- `GET  /api/crm/stats` — CRM istatistikleri (günlük/haftalık/aylık)
- `POST /api/crm/translate` — AI destekli Türkçeye çeviri
- Departmanlar: `technical`, `front_desk`, `kitchen`, `housekeeping`, `management`, `other`
- Kaynaklar: `manual`, `whatsapp`, `phone`, `email`
- WhatsApp bildirim entegrasyonu (Meta Cloud API + Twilio)
- Otomatik dil algılama ve AI çevirisi

#### 👤 CRM — Misafir Yönetimi (Guests)
- `GET  /api/crm/guests` — Misafir listesi
- `POST /api/crm/guests` — Misafir ekleme + hoş geldiniz WhatsApp mesajı
- `POST /api/crm/guests/{id}/welcome` — Hoş geldiniz mesajı gönderme

#### 🍸 Bar Stok Yönetimi (Bar Stock)
- `GET  /api/bar/{barId}/stock` — Stok görüntüleme
- `POST /api/bar/{barId}/stock` — Stok kaydetme
- `GET  /api/bar/{barId}/stock/export` — Excel export
- Günlük sayım, tüketim ve maliyet takibi (TL/EUR)

#### 🍽️ Restoran Rezervasyonları (Reservations)
- `CRUD /api/reservations` — Rezervasyon yönetimi
- Restoranlar: Pruva, Filika, Italian
- WhatsApp ile onay bildirimi

#### ⭐ Misafir Yorumları (Reviews)
- `CRUD /api/reviews` — Yorum yönetimi
- `GET  /api/reviews/google/fetch` — Google Places API'den yorum çekme
- Platform bazlı filtreleme

#### 🍕 Restoran Menü Yönetimi (Menu)
- `CRUD /api/restaurants/{id}/menu` — Menü yönetimi
- `POST /api/menu/{id}/image` — Menü görseli yükleme
- Kategoriler: `starter`, `main`, `dessert`, `drink`

### Entegrasyonlar

| Servis | Kullanım |
|--------|----------|
| **Meta WhatsApp Cloud API** | Prodüksiyon WhatsApp mesajlaşma |
| **Twilio** | Sandbox/test WhatsApp mesajlaşma |
| **Google Places API** | Otel yorumlarını çekme |
| **Emergent LLM** | AI ile mesaj çevirisi (Türkçeye) |

### Yetkilendirme Matrisi

| Endpoint Grubu | Admin | Technician | Customer |
|----------------|:-----:|:----------:|:--------:|
| Şirketler (CRUD) | ✅ | ❌ (R) | ❌ (R*) |
| Kullanıcılar | ✅ | ❌ | ❌ |
| Varlıklar (CUD) | ✅ | ❌ | ❌ |
| Varlıklar (R) | ✅ | ✅ | ✅* |
| Ticket (CUD) | ✅ | ✅ | ❌ |
| Ticket (R) | ✅ | ✅* | ✅* |
| Servis Form | ✅ | ✅ | ✅ (R) |
| Teklifler | ✅ | ❌ | ✅ (R) |
| CRM (Otel) | ✅ | ✅ | ✅ |

> `*` = Sadece kendi şirketine/atamasına ait verileri görebilir

---

## 🎨 Frontend

### Teknoloji Yığını

| Teknoloji | Versiyon | Açıklama |
|-----------|----------|----------|
| **React** | 19.x | UI framework |
| **React Router** | 7.x | Client-side routing |
| **TailwindCSS** | 3.4.x | Utility-first CSS |
| **Radix UI / shadcn/ui** | — | 46 adet headless UI bileşeni |
| **Axios** | 1.8.x | HTTP client |
| **Recharts** | 3.6.x | Dashboard grafikleri |
| **React Hook Form + Zod** | — | Form yönetimi & doğrulama |
| **Lucide React** | — | İkon kütüphanesi |
| **date-fns** | 4.x | Tarih işlemleri |
| **Sonner** | — | Toast bildirimleri |
| **CRACO** | 7.x | CRA konfigürasyon override |

### Sayfa Yapısı

```
src/pages/
├── Login.jsx                # Giriş sayfası
├── Register.jsx             # Kayıt sayfası
├── Dashboard.jsx            # Ana dashboard + istatistikler
│
├── 📂 IT Danışmanlık
│   ├── Tickets.jsx          # Servis talepleri listesi
│   ├── TicketForm.jsx       # Talep oluşturma/düzenleme
│   ├── Assets.jsx           # Ekipman listesi
│   ├── AssetForm.jsx        # Ekipman ekleme/düzenleme
│   ├── Proposals.jsx        # Teklif listesi
│   ├── ProposalForm.jsx     # Teklif oluşturma/düzenleme
│   ├── ServiceForms.jsx     # Servis formları
│   ├── Companies.jsx        # Şirket listesi
│   └── CompanyForm.jsx      # Şirket detay/düzenleme (KVKK envanter dahil)
│
├── 📂 Otel CRM
│   ├── CRM.jsx              # Misafir talepleri dashboard
│   ├── CRMGuests.jsx        # Misafir yönetimi
│   └── CRMDepartment.jsx    # Departman bazlı talep görünümü
│
├── 📂 Otel Operasyon
│   ├── BarStock.jsx         # Bar stok sayım & maliyet
│   ├── GuestReservations.jsx # Restoran rezervasyonları
│   └── GuestReviews.jsx     # Misafir yorumları (Google Reviews)
│
├── 📂 Yönetim
│   ├── Users.jsx            # Kullanıcı yönetimi
│   └── Notifications.jsx   # Bildirim merkezi
```

### Routing Yapısı

| Path | Sayfa | Erişim |
|------|-------|--------|
| `/login` | Giriş | Public |
| `/register` | Kayıt | Public |
| `/dashboard` | Dashboard | Protected |
| `/tickets`, `/tickets/new`, `/tickets/:id` | Servis Talepleri | Protected |
| `/assets`, `/assets/new`, `/assets/:id` | Ekipmanlar | Protected |
| `/proposals`, `/proposals/new`, `/proposals/:id` | Teklifler | Protected |
| `/companies`, `/companies/new`, `/companies/:id` | Şirketler | Protected |
| `/users` | Kullanıcılar | Protected |
| `/service-forms` | Servis Formları | Protected |
| `/notifications` | Bildirimler | Protected |
| `/crm` | Otel CRM Dashboard | Protected |
| `/crm/guests` | Misafir Yönetimi | Protected |
| `/crm/dept/:deptId` | Departman Talepleri | Protected |
| `/bar/:barId` | Bar Stok | Protected |
| `/guest/reservations` | Rezervasyonlar | Protected |
| `/guest/reviews` | Misafir Yorumları | Protected |

### State Yönetimi

- **AuthContext** — Kullanıcı oturumu, roller, JWT token
- **localStorage** — Token & kullanıcı bilgisi persist
- **Sayfa bazlı state** — Her sayfa kendi local state'ini yönetir (`useState`, `useEffect`)
- **Axios Interceptors** — Otomatik token ekleme, 401 durumunda logout

### UI Tasarım Sistemi

- **Renk Paleti:** Orwion yeşil (`#66a345`), lacivert (`#1B3A57`), gri (`#2C3E50`)
- **Font:** Manrope (başlık), Inter (gövde), JetBrains Mono (kod)
- **Animasyonlar:** fade-in, slide-in, accordion
- **Dark Mode:** Destekli (CSS değişkenleri ile)

---

## 🗃️ Database (MongoDB)

### Veritabanı: MongoDB (Async — Motor)

Bağlantı `MONGO_URL` ve `DB_NAME` ortam değişkenleri ile yapılandırılır.

### Koleksiyonlar (Collections)

| Koleksiyon | Açıklama | Birincil Anahtar |
|------------|----------|-----------------|
| `users` | Kullanıcılar | `id` (UUID) |
| `companies` | Şirketler | `id` (UUID) |
| `assets` | IT ekipmanlar | `id` (UUID) |
| `tickets` | Servis talepleri | `id` (UUID) |
| `service_forms` | Servis formları | `id` (UUID) |
| `proposals` | Teklifler | `id` (UUID) |
| `notifications` | Bildirimler | `id` (UUID) |
| `inventory` | KVKK envanter | `id` (UUID) |
| `guest_requests` | Misafir talepleri | `id` (UUID) |
| `guests` | Otel misafirleri | `id` (UUID) |
| `bar_stock` | Bar stok kayıtları | `id` (UUID) |
| `reservations` | Restoran rezervasyonları | `id` (UUID) |
| `reviews` | Misafir yorumları | `id` (UUID) |
| `menu_items` | Restoran menüleri | `id` (UUID) |

### Veri Şemaları (Önemli Koleksiyonlar)

#### `users`
```json
{
  "id": "uuid",
  "email": "string (unique)",
  "password": "string (bcrypt hash)",
  "name": "string",
  "role": "admin | customer | technician",
  "company_id": "string | null",
  "phone": "string | null",
  "created_at": "ISO 8601"
}
```

#### `companies`
```json
{
  "id": "uuid",
  "name": "string",
  "address": "string | null",
  "phone": "string | null",
  "email": "string | null",
  "tax_number": "string | null",
  "contact_person": "string | null",
  "created_at": "ISO 8601"
}
```

#### `tickets`
```json
{
  "id": "uuid",
  "title": "string",
  "description": "string",
  "asset_id": "string | null",
  "company_id": "string",
  "created_by": "string (user_id)",
  "assigned_to": "string (user_id) | null",
  "status": "pending | assigned | in_progress | completed | cancelled",
  "priority": "low | medium | high | urgent",
  "attachments": ["string"],
  "resolution_notes": "string | null",
  "created_at": "ISO 8601",
  "updated_at": "ISO 8601"
}
```

#### `guest_requests`
```json
{
  "id": "uuid",
  "guest_name": "string",
  "room_number": "string",
  "guest_phone": "string | null (E.164)",
  "original_message": "string",
  "translated_message": "string | null",
  "detected_language": "string | null",
  "department": "technical | front_desk | kitchen | housekeeping | management | other",
  "priority": "low | medium | high | urgent",
  "status": "pending | in_progress | resolved | cancelled",
  "source": "manual | whatsapp | phone | email",
  "assigned_to": "string | null",
  "resolution_notes": "string | null",
  "notes": "string | null",
  "whatsapp_sent": "boolean",
  "created_at": "ISO 8601",
  "updated_at": "ISO 8601",
  "resolved_at": "ISO 8601 | null"
}
```

#### `proposals`
```json
{
  "id": "uuid",
  "title": "string",
  "company_id": "string",
  "created_by": "string (user_id)",
  "line_items": [
    {
      "description": "string",
      "quantity": "number",
      "unit_price": "number",
      "item_type": "product | labor | service"
    }
  ],
  "subtotal": "number",
  "discount_percent": "number",
  "discount_amount": "number",
  "tax_percent": "number",
  "tax_amount": "number",
  "total": "number",
  "status": "draft | sent | approved | rejected | expired",
  "notes": "string | null",
  "valid_until": "ISO 8601 | null",
  "created_at": "ISO 8601",
  "updated_at": "ISO 8601"
}
```

#### `inventory` (KVKK)
```json
{
  "id": "uuid",
  "company_id": "string",
  "device_type": "pc | laptop | printer | scanner | server | network | other",
  "device_name": "string",
  "brand": "string | null",
  "model": "string | null",
  "serial_number": "string | null",
  "mac_address": "string | null",
  "ip_address": "string | null",
  "user_name": "string | null",
  "username": "string | null",
  "password": "string | null",
  "location": "string | null",
  "notes": "string | null",
  "quantity": "number",
  "created_at": "ISO 8601",
  "updated_at": "ISO 8601"
}
```

#### `bar_stock`
```json
{
  "id": "uuid",
  "bar_id": "string",
  "date": "string (YYYY-MM-DD)",
  "euro_rate": "number",
  "items": [
    {
      "product_name": "string",
      "unit": "string",
      "yesterday_remaining": "number",
      "received": "number",
      "today_count": "number",
      "consumption": "number",
      "unit_price_tl": "number",
      "total_cost_tl": "number",
      "total_cost_eur": "number"
    }
  ],
  "created_at": "ISO 8601",
  "updated_at": "ISO 8601"
}
```

### İlişkiler (Relations)

```
users.company_id         → companies.id
tickets.company_id       → companies.id
tickets.created_by       → users.id
tickets.assigned_to      → users.id
tickets.asset_id         → assets.id
assets.company_id        → companies.id
service_forms.ticket_id  → tickets.id
service_forms.company_id → companies.id
service_forms.technician_id → users.id
proposals.company_id     → companies.id
proposals.created_by     → users.id
notifications.user_id    → users.id
inventory.company_id     → companies.id
guest_requests.assigned_to → users.id
menu_items.restaurant_id → (sabit: pruva, filika, italian)
```

> ⚠️ MongoDB'de foreign key constraint yoktur. İlişkiler uygulama seviyesinde yönetilmektedir.

---

## 🔧 Ortam Değişkenleri

```env
# MongoDB
MONGO_URL=mongodb+srv://...
DB_NAME=orwion_crm

# JWT
JWT_SECRET=your-secret-key

# Twilio (Sandbox)
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886

# Meta WhatsApp Cloud API (Production)
META_WHATSAPP_TOKEN=...
META_PHONE_NUMBER_ID=...
META_WEBHOOK_VERIFY_TOKEN=...
USE_META_API=true

# Google Places API
GOOGLE_PLACES_API_KEY=...
GOOGLE_PLACE_ID=...

# AI/LLM
EMERGENT_LLM_KEY=...

# Otel
HOTEL_NAME=Orwion Otel

# CORS
CORS_ORIGINS=http://localhost:3000
```

Frontend:
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

---

## 🚀 Kurulum & Çalıştırma

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # Ortam değişkenlerini düzenle
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Frontend

```bash
cd frontend
yarn install
yarn start                      # http://localhost:3000
```

### Prodüksiyon Build

```bash
cd frontend
yarn build                      # build/ klasörüne çıktı
```

---

## 📐 Mimari Diyagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │  Auth    │ │ IT Mgmt  │ │Hotel CRM │ │  Hotel Ops       │   │
│  │  Pages   │ │  Pages   │ │  Pages   │ │  (Bar/Rsrv/Rev)  │   │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────────┬─────────┘   │
│       └──────┬──────┴──────┬─────┴────────────────┘             │
│              │  Axios API Client (lib/api.js)                   │
│              │  AuthContext (JWT in localStorage)                │
└──────────────┼──────────────────────────────────────────────────┘
               │ HTTP REST (JSON)
               ▼
┌──────────────────────────────────────────────────────────────────┐
│                    BACKEND (FastAPI + Uvicorn)                    │
│  ┌──────────┐ ┌───────────┐ ┌──────────────┐ ┌──────────────┐  │
│  │Auth/JWT  │ │ IT Mgmt   │ │  Hotel CRM   │ │  Hotel Ops   │  │
│  │Middleware│ │ (Tickets, │ │ (Requests,   │ │ (BarStock,   │  │
│  │          │ │  Assets,  │ │  Guests,     │ │  Reserv.,    │  │
│  │          │ │  Propsl.) │ │  WhatsApp)   │ │  Reviews,    │  │
│  │          │ │           │ │              │ │  Menu)       │  │
│  └──────────┘ └───────────┘ └──────────────┘ └──────────────┘  │
│                              │                                   │
│  ┌───────────────────────────┼───────────────────────────────┐  │
│  │          Entegrasyonlar:  │                                │  │
│  │  Meta WhatsApp · Twilio · Google Places · Emergent LLM    │  │
│  └───────────────────────────┼───────────────────────────────┘  │
└──────────────────────────────┼──────────────────────────────────┘
                               │ Motor (Async)
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│                      DATABASE (MongoDB Atlas)                     │
│                                                                   │
# 🏨 Orwion CRM — Otel & IT Danışmanlık Yönetim Platformu

Orwion Teknoloji tarafından geliştirilen, otel operasyonları ve IT danışmanlık hizmetlerini tek çatı altında yöneten modern, full-stack bir CRM uygulamasıdır. Bu proje Python/MongoDB stack'inden modern NestJS/PostgreSQL/Vite yığınına başarıyla taşınmıştır.

---

## 📁 Proje Yapısı

```
CRM/
├── backend/                    # NestJS (Node.js) Backend
│   ├── src/
│   │   ├── auth/               # JWT Auth & Yetkilendirme
│   │   ├── crm/                # Otel Misafir Talepleri & Stats
│   │   ├── tickets/            # IT Destek Talepleri
│   │   ├── companies/          # Şirket & KVKK Envanter
│   │   ├── prisma/             # Veritabanı Şeması & Client
│   │   └── common/             # Filtreler, Interceptorlar, Utils
│   ├── test/                   # E2E Testler (Jest)
│   ├── prisma/schema.prisma     # Prisma ORM Şeması
│   └── .env                    # Ortam değişkenleri
├── frontend/                   # Vite + React (TypeScript Yolunda)
│   ├── src/
│   │   ├── components/ui/      # Shadcn/UI (Tailwind tabanlı)
│   │   ├── pages/              # CRM, IT ve Operasyon Sayfaları
│   │   ├── lib/api.js          # Axios API Client (camelCase)
│   │   └── context/            # AuthContext
│   └── vite.config.js          # Vite Konfigürasyonu
├── docker-compose.yml          # Container orkestrasyonu
├── design_guidelines.json      # Tasarım kuralları
└── projectrules.md             # Agent/Geliştirici kuralları
```

---

## ⚙️ Backend Teknolojileri

| Teknoloji | Açıklama |
|-----------|----------|
| **NestJS** | Mimari odaklı, modüler Node.js framework |
| **PostgreSQL** | İlişkisel veritabanı (Reliability & Performance) |
| **Prisma ORM** | Type-safe veritabanı erişimi & Migrations |
| **Passport/JWT** | Güvenli kimlik doğrulama |
| **Gemini AI** | Otomatik dil algılama & Çeviri (Guest Requests) |
| **Swagger** | API Dökümantasyonu (/docs) |

---

## 🚀 Başlatma

### Docker ile (Önerilen)

```bash
docker-compose up -d
```

### Manuel Kurulum

**Backend:**
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run start:dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

---

## 📋 API Dökümantasyonu

Uygulama çalışırken `http://localhost:3001/docs` adresinden tüm endpoint listesine, DTO tanımlarına ve test arayüzüne (Swagger) ulaşabilirsiniz. Tüm veriler frontend ile **camelCase** formatında senkronize çalışır.

---

## 🛠️ Testler

E2E (End-to-End) testleri çalıştırmak için:
```bash
cd backend
npm run test:e2e
```
