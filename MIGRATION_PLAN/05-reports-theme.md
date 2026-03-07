# Faz 18 — Raporlar Modülü & Görsel İyileştirmeler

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