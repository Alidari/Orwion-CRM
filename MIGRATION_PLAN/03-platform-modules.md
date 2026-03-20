# Faz 12-14 — PWA, Multi-Tenancy, Misafir Portalı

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

### 14D — Misafir Portalı Modülleri & WhatsApp Yönlendirme (2026-03-15)
- [x] **14D.1** — `GuestMenuView.jsx`: Misafir için read-only restoran menü sayfası (kategorilere göre gruplu).
- [x] **14D.2** — `GuestMyReservations.jsx`: Misafir kendi rezervasyonlarını görebileceği sayfa.
- [x] **14D.3** — `GuestDashboard.jsx` güncelleme: "Restoran/Menü" ve "Rezervasyonlarım" butonlarını aktif hale getirme.
- [x] **14D.4** — WhatsApp FAB (Floating Action Button): Dashboard'a `wa.me` yönlendirmeli WhatsApp iletişim butonu.
- [x] **14D.5** — `GET /auth/guest/info` endpoint'i: Otel WhatsApp numarasını döndüren backend endpoint.
- [x] **14D.6** — `App.jsx`'e `/guest/menu` ve `/guest/my-reservations` route'ları eklendi.
- [x] **14D.7** — `GuestLeaveReview.jsx`: Misafir yorum/değerlendirme formu (yıldız puanlama + yorum).

---