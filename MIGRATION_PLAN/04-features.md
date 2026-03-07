# Faz 15-17 — Anketler, Kurulum Sihirbazı, Ayarlar Modülü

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

### 17B — Entegrasyon Ayarları (WhatsApp Şablon Yönetimi) ✅
- [x] **17B.1** — **Twilio Şablonları & Çeviri:** Admin panelinden WhatsApp şablonlarını listeleme, oluşturma, silme. AI (`TranslationService` via Gemini) ile diğer dillere otomatik çevirme. Twilio Content API ile şablon oluşturma ve WhatsApp onayına gönderme.
- [x] **17B.2** — **Otomasyon Kuralları (Automation Rules):** Sistem event'leri (`GUEST_CREATED`, `RESERVATION_CREATED`) ile belirli WhatsApp şablonlarını eşleştirme. Şablondaki değişkenlerin sistem verilerine otomatik mapping'i (variableMapping). Mesaj önizleme endpoint'i (previewRule).
- [x] **17B.3** — **Arka Plan Gönderim Kuyruğu:** BullMQ (Redis) tabanlı `whatsapp-outbound` kuyruğu ile güvenilir mesaj gönderimi. Başarısız gönderimler için 5 deneme, exponential backoff. Gönderim sonrası kaynak model (Guest/Reservation) durumu otomatik güncelleme.
- [ ] **17B.4** — Bildirim tercihleri ve API anahtarları yönetimi (Twilio) — Arayüz üzerinden API key yönetimi (henüz .env'den okuyor).

---