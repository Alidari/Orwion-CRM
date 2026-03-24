# Faz 40 — Dinamik Departman/Bar Yönetimi & Otel Oluşturma Wizard'ı ✅ Tamamlandı (2026-03-22)

> **Amaç:** Sidebar'daki departman ve bar menülerini şirket bazlı dinamik hale getirmek, hardcoded departman referanslarını API-driven listeye dönüştürmek ve yeni otel oluşturmayı 6 adımlı bir wizard'a taşımak.

---

## 40A — Dinamik Sidebar Yönetimi (Department & Bar Stock CRUD)

> Sidebar'daki "Departmanlar" ve "Bar Stock" bölümleri her şirkette sabit geliyordu. Artık şirket bazlı eklenip/silinip/düzenlenebilir.

### Backend
- [x] **40A.1** — Prisma schema'ya `Department` ve `Bar` modelleri eklendi (name, slug, icon, color, order, companyId)
- [x] **40A.2** — `DepartmentsModule` (CRUD) + `BarStockModule` (bar CRUD) oluşturuldu
- [x] **40A.3** — Slug auto-generation (Türkçe karakter desteği), companyId bazlı unique constraint
- [x] **40A.4** — `CompanyService.create()` → yeni şirket oluşturulurken default 5 departman + 7 bar otomatik seed

### Frontend
- [x] **40A.5** — `useSidebarConfig.js` hook'u: departman/bar listesini API'den çekip sidebar'ı dinamik oluşturur
- [x] **40A.6** — Sidebar'da "+ Ekle" butonu (kesikli çizgi), inline ekleme, düzenleme/silme dialog'ları
- [x] **40A.7** — İkon seçici (15 Lucide ikon), renk seçici (10 renk palette)

### Dosyalar
| Dosya | Değişiklik |
|-------|-----------|
| `backend/prisma/schema.prisma` | `Department`, `Bar` modelleri |
| `backend/src/departments/*` | Yeni modül (controller, service, DTO) |
| `backend/src/bar-stock/bar-stock.service.ts` | Bar CRUD + slug auto-gen |
| `backend/src/company/company.service.ts` | Default departman/bar seed |
| `frontend/src/hooks/useSidebarConfig.js` | Dinamik sidebar hook |
| `frontend/src/components/Layout.jsx` | Sidebar + Ekle / düzenle / sil UI |

---

## 40B — Dinamik Departman Referansları (Hardcoded → API-Driven)

> CRM talep sistemi, raporlar ve misafir portalındaki hardcoded departman sabitleri API-driven listeye dönüştürüldü.

- [x] **40B.1** — `CRM.jsx` → `DEPARTMENTS` sabit array kaldırıldı, `useSidebarConfig()` + `ICON_MAP` ile dinamik
- [x] **40B.2** — `CRMDepartment.jsx` → `DEPT_CONFIG_FALLBACK` + `DEPT_KEY_MAP` kaldırıldı, API'den direkt
- [x] **40B.3** — `GuestNewRequest.jsx` → Statik 4 departman yerine `departmentsAPI.getAll()` ile dinamik fetch
- [x] **40B.4** — `GuestRequests.jsx` → Hardcoded `housekeeping` çevirisi kaldırıldı
- [x] **40B.5** — `reports.service.ts` → `normalizeDepartment()` backward compat için korundu (eski veriler)
- [ ] **40B.6** — `whatsapp-ai.processor.ts` → AI prompt'a dinamik departman injection (Future Work)

### Dosyalar
| Dosya | Değişiklik |
|-------|-----------|
| `frontend/src/pages/CRM.jsx` | `DEPARTMENTS` → `allDepartments` (useSidebarConfig + EXTRA_CATEGORIES) |
| `frontend/src/pages/CRMDepartment.jsx` | `DEPT_KEY_MAP` → `dept.name` direkt kullanım + `LEGACY_SLUG_MAP` |
| `frontend/src/pages/GuestNewRequest.jsx` | `departmentsAPI.getAll()` + fallback |
| `frontend/src/pages/GuestRequests.jsx` | `req.department` direkt gösterim |

---

## 40C — Step-by-Step Otel Oluşturma Wizard'ı

> Yeni otel oluşturma artık 6 adımlı wizard ile yapılıyor. SuperAdmin tüm ayarları (modüller, departmanlar, barlar) oluşturma esnasında belirleyebiliyor.

### Wizard Adımları
| Adım | İçerik |
|------|--------|
| 1 | Temel Bilgiler (isim, email, telefon, adres, VKN, yetkili) |
| 2 | Logo Yükleme (drag & drop) |
| 3 | Aktif Modüller (CompanyModuleToggles bileşeni) |
| 4 | Departmanlar (default 5 + custom ekleme, ikon/renk seçici) |
| 5 | Bar Noktaları (default 7 + custom ekleme, ikon seçici) |
| 6 | Özet & Oluştur (tüm seçimlerin önizlemesi) |

### Backend
- [x] **40C.1** — `CreateCompanyDto` genişletildi: `activeModules`, `logoUrl`, `departments[]`, `bars[]`
- [x] **40C.2** — `CompanyService.create()` → custom departman/bar/modül desteği (yoksa default fallback)
- [x] **40C.3** — `UpdateCompanyDto` → wizard field'larından bağımsız hale getirildi (Prisma uyumu)

### Frontend
- [x] **40C.4** — `CompanyWizard.jsx` oluşturuldu (animasyonlu stepper, 6 adım)
- [x] **40C.5** — `Settings.jsx` → `AVAILABLE_MODULES` ve `CompanyModuleToggles` export edildi
- [x] **40C.6** — `Settings.jsx` → Modüller sekmesine "Yeni Otel Ekle" butonu eklendi
- [x] **40C.7** — `App.jsx` → `/companies/new` route'u `CompanyWizard`'a yönlendirildi

### Dosyalar
| Dosya | Değişiklik |
|-------|-----------|
| `backend/src/company/dto/create-company.dto.ts` | `departments[]`, `bars[]`, `activeModules`, `logoUrl` eklendi |
| `backend/src/company/dto/update-company.dto.ts` | Bağımsız DTO (PartialType kaldırıldı) |
| `backend/src/company/company.service.ts` | Custom seed desteği |
| `frontend/src/pages/CompanyWizard.jsx` | **[YENİ]** 6 adımlı wizard |
| `frontend/src/pages/Settings.jsx` | Export + "Yeni Otel Ekle" butonu |
| `frontend/src/App.jsx` | Route güncelleme |

---

## SuperAdmin effectiveCompanyId Fix

- [x] SuperAdmin farklı otel filtresi seçtiğinde bar/departman oluşturma `user.effectiveCompanyId || user.companyId` kullanır

---

## Bilinen Sınırlamalar & Future Work

| Konu | Durum | Not |
|------|-------|-----|
| `GuestRequest.department` String → FK migration | ⏳ Future | Mevcut veriler String, FK dönüşümü ayrı faz |
| WhatsApp AI prompt'a dinamik departman injection | ⏳ Future | Performans maliyeti var, her mesajda DB sorgusu gerekir |
| `reports.service.ts` normalizeDepartment cleanup | ⏳ Future | Eski veriler temizlenince kaldırılabilir |
