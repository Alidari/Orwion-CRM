# Faz 31-38 — PRD Backlog Özellikleri

> **Kaynak:** Orijinal `PRD.md` (v1.2, Ocak 2026) backlog kalemleri.
> Bu fazlar, projenin ilk planlamasında (el değiştirmeden önce) öngörülmüş ancak mevcut yol haritasına dahil edilmemiş özelliklerdir.

---

## Faz 31 — Dijital İmza (Servis Formları İçin) ✍️

> **Amaç:** Servis formlarına ekran üzeri dijital imza eklenmesi. Saha teknikeri müşteriden dijital imza alarak formu tamamlar.
> **Tahmini Süre:** ~2 gün
> **PRD Öncelik:** P0

### 31A — Canvas Tabanlı İmza Bileşeni (Frontend)
- [ ] **31A.1** — İmza bileşeni oluşturulması (`SignaturePad.jsx`):
  - HTML5 Canvas API veya `react-signature-canvas` kütüphanesi kullanılarak dokunmatik/mouse ile imza çizimi.
  - Temizle, Geri Al butonları.
  - İmza tamamlandığında Base64 PNG veya SVG çıktısı.
- [ ] **31A.2** — `ServiceForms.jsx` form akışına imza adımının eklenmesi:
  - Form doldurucu imza bölümü → "Müşteri İmzası" ve "Teknisyen İmzası" alanları.
  - İmza zorunluluğu toggle'ı (admin ayarları).
- [ ] **31A.3** — Mobil (PWA) uyumlu imza deneyimi:
  - Parmakla çizim desteği, uygun canvas boyutu.
  - Landscape (yatay mod) önerisi/kilitlemesi.

### 31B — Backend İmza Desteği
- [ ] **31B.1** — `ServiceForm` Prisma modeline `customerSignature String?` ve `technicianSignature String?` alanlarının eklenmesi.
- [ ] **31B.2** — İmza verisinin Base64 olarak kaydedilmesi veya dosya olarak upload edilmesi (upload servisi ile).
- [ ] **31B.3** — Migration: `npx prisma migrate dev --name add_signature_fields`
- [ ] **31B.4** — Mevcut PDF çıktısına (Faz 25A) imza görselinin eklenmesi.

### 31C — Test & Doğrulama
- [ ] **31C.1** — E2E testi: İmza ile form oluşturma ve PDF'de imza görüntüleme.
- [ ] **31C.2** — Mobil PWA üzerinden imza testi.

### Kabul Kriterleri
- [ ] Servis formu oluşturulurken dijital imza alınabilir.
- [ ] İmza PDF çıktısında görünür.
- [ ] Mobil cihazlarda parmakla rahat çizilebilir.

---

## Faz 32 — Veri Dışa Aktarma (Excel & CSV Export) 📊

> **Amaç:** Tüm ana modüllerdeki (varlıklar, talepler, misafirler, servis geçmişi vb.) verilerin Excel ve CSV formatında dışa aktarılabilmesi.
> **Tahmini Süre:** ~2 gün
> **PRD Öncelik:** P0

### 32A — Backend Export Altyapısı
- [ ] **32A.1** — `ExportService` oluşturulması (`src/common/export.service.ts`):
  - Generic export fonksiyonu: `exportToExcel(data, columns, sheetName)` → Buffer döner.
  - `exceljs` veya `xlsx` kütüphanesi kullanımı.
- [ ] **32A.2** — CSV export fonksiyonu: `exportToCsv(data, columns)` → Buffer döner.
- [ ] **32A.3** — Export endpoint pattern'i: `GET /api/{modül}/export?format=xlsx|csv&filters...`

### 32B — Modül Bazlı Export Endpoint'leri
- [ ] **32B.1** — `GET /api/assets/export` — Varlık listesi (kategori, garanti durumu, şirket bilgisi).
- [ ] **32B.2** — `GET /api/tickets/export` — Servis talepleri geçmişi (durum, atanan, çözüm süresi).
- [ ] **32B.3** — `GET /api/crm/guests/export` — Misafir listesi (oda, check-in/out, iletişim).
- [ ] **32B.4** — `GET /api/crm/requests/export` — Misafir talepleri (departman, öncelik, durum, çözüm süresi).
- [ ] **32B.5** — `GET /api/bar-stock/export` — Bar stok hareketleri.
- [ ] **32B.6** — `GET /api/reservations/export` — A la carte rezervasyonlar.

### 32C — Frontend Export Butonları
- [ ] **32C.1** — Tüm listeleme sayfalarına "⬇ Excel İndir" ve "⬇ CSV İndir" butonları:
  - Mevcut filtreleri koruyarak export yapılması (tarih, durum, departman vb.).
  - İndirme sırasında loading indicator.
- [ ] **32C.2** — Raporlar sayfasına toplu export seçeneği.

### Kabul Kriterleri
- [ ] Her ana modülde Excel/CSV export çalışıyor.
- [ ] Export, aktif filtreleri yansıtıyor.
- [ ] Dosya adında tarih ve modül bilgisi yer alıyor (ör: `varlıklar_2026-03-15.xlsx`).

---

## Faz 33 — Servis Formu & Teklif PDF Çıktıları 📄

> **Amaç:** Mevcut PDF altyapısını (Faz 25A) genişleterek Servis Formları ve Teklifler için profesyonel PDF çıktıları oluşturmak.
> **Tahmini Süre:** ~2 gün
> **PRD Öncelik:** P0

### 33A — Servis Formu PDF
- [ ] **33A.1** — `GET /api/service-forms/:id/pdf` endpoint'i:
  - Şirket logosu, form detayları, dijital imzalar (Faz 31 ile entegre).
  - Profesyonel kurumsal tasarım (Orwion markalı header/footer).
- [ ] **33A.2** — Frontend'de "PDF İndir" butonu → browser'da dosya indirme.

### 33B — Teklif PDF
- [ ] **33B.1** — `GET /api/proposals/:id/pdf` endpoint'i:
  - Kalem bazlı ürün/hizmet tablosu, birim fiyat, indirim, KDV hesaplaması.
  - Toplam tutar, ödeme koşulları.
  - Şirket logosu ve imza alanı.
- [ ] **33B.2** — Frontend'de "Teklifi PDF Olarak İndir" butonu.
- [ ] **33B.3** — Teklif durumu "Gönderildi" olduğunda müşteriye PDF linkiyle e-posta (Faz 28 ile entegre — opsiyonel).

### Kabul Kriterleri
- [ ] Servis formu PDF'i profesyonel ve okunaklı görünüyor.
- [ ] Teklif PDF'i kalem bazlı tabloyu ve hesaplamaları doğru yansıtıyor.
- [ ] Her iki PDF çıktısında şirket logosu ve markalaması var.

---

## Faz 34 — Push Bildirimler (Browser Notification API) 🔔

> **Amaç:** PWA altyapısı üzerine tarayıcı push bildirimlerini eklemek. Uygulama arka plandayken veya kapalıyken bildirimlerin kullanıcıya ulaşması.
> **Tahmini Süre:** ~2 gün
> **PRD Öncelik:** P1

### 34A — Service Worker Push Desteği
- [ ] **34A.1** — Mevcut PWA Service Worker'ına push event handler eklenmesi.
- [ ] **34A.2** — `web-push` kütüphanesi ile VAPID anahtarları oluşturulması.
- [ ] **34A.3** — Backend'e push subscription endpoint'i: `POST /api/notifications/push/subscribe`
  - Kullanıcı push subscription bilgisinin veritabanına kaydedilmesi.

### 34B — Backend Push Gönderimi
- [ ] **34B.1** — `PushNotificationService` oluşturulması:
  - `sendPush(userId, title, body, url)` → web-push kütüphanesiyle gönderim.
- [ ] **34B.2** — Mevcut `NotificationService.create()` sonrasına push gönderim eklenmesi.
- [ ] **34B.3** — Push gönderimlerinin kuyruğa (BullMQ) bağlanması.

### 34C — Frontend İzin Yönetimi
- [ ] **34C.1** — Kullanıcıya "Bildirimlere izin ver" dialog'u gösterilmesi (ilk girişte).
- [ ] **34C.2** — Ayarlar sayfasında push bildirimleri açma/kapama toggle'ı.
- [ ] **34C.3** — Push bildirime tıklandığında ilgili sayfaya yönlendirme.

### Kabul Kriterleri
- [ ] Uygulama arka plandayken tarayıcıda push bildirimi görünüyor.
- [ ] Bildirime tıklanınca ilgili sayfa açılıyor.
- [ ] Kullanıcı bildirim tercihlerini yönetebiliyor.

---

## Faz 35 — Barkod / QR Kod Okuma (Varlık Yönetimi) 📱

> **Amaç:** Varlık (asset) takibinde barkod/QR kod okuma ile hızlı envanter sayımı ve cihaz bulma özelliği.
> **Tahmini Süre:** ~2 gün
> **PRD Öncelik:** P1

### 35A — Barkod/QR Okuma Bileşeni
- [ ] **35A.1** — `BarcodeScanner.jsx` bileşeni:
  - Kamera erişimi ile gerçek zamanlı barkod/QR okuma (`html5-qrcode` veya `@zxing/browser` kütüphanesi).
  - PWA uyumlu — mobil kamera desteği.
- [ ] **35A.2** — Varlık detay sayfasında QR kod oluşturma (`qrcode` kütüphanesi):
  - Her varlık için benzersiz QR kod → yazdırılıp cihaza yapıştırılabilir.

### 35B — Varlık Modülü Entegrasyonu
- [ ] **35B.1** — Assets sayfasına "📷 Barkod Tara" butonu:
  - Barkod/QR okunduğunda → ilgili varlık detayına yönlendirme.
  - Bulunamazsa → "Varlık bulunamadı, yeni kayıt oluşturmak ister misiniz?" dialog'u.
- [ ] **35B.2** — Toplu envanter sayımı modu:
  - Art arda barkod tarama → taranan cihazların listesi.
  - "Sayım Tamamla" → taranan vs. kayıtlı cihaz karşılaştırma raporu.
- [ ] **35B.3** — `Asset` Prisma modeline `barcode String? @unique` alanı eklenmesi.

### Kabul Kriterleri
- [ ] Mobil cihaz kamerası ile barkod/QR okunabiliyor.
- [ ] Taranan kod, varlık detayını açıyor.
- [ ] Varlıklar için QR kod yazdırılabiliyor.

---

## Faz 36 — Sözleşme Yönetimi Modülü 📑

> **Amaç:** Müşteri şirketlerle yapılan hizmet/bakım sözleşmelerinin dijital yönetimi, süre takibi ve yenilme hatırlatmaları.
> **Tahmini Süre:** ~3 gün
> **PRD Öncelik:** P1

### 36A — Veritabanı & Backend
- [ ] **36A.1** — `Contract` Prisma modeli:
  ```prisma
  model Contract {
    id            String    @id @default(uuid())
    title         String
    companyId     String
    company       Company   @relation(fields: [companyId], references: [id])
    type          String    // maintenance, service, license, other
    startDate     DateTime
    endDate       DateTime
    value         Float?    // Sözleşme bedeli
    currency      String    @default("TRY")
    status        String    @default("active") // active, expired, cancelled, pending_renewal
    description   String?
    attachmentUrl String?   // PDF dosyası
    reminderDays  Int       @default(30) // Bitiş öncesi kaç gün hatırlatma
    createdAt     DateTime  @default(now())
    updatedAt     DateTime  @updatedAt
  }
  ```
- [ ] **36A.2** — CRUD endpoint'leri: `GET/POST/PATCH/DELETE /api/contracts`
- [ ] **36A.3** — Sözleşme bitiş yaklaştığında otomatik bildirim (CRON):
  - `reminderDays` gün kala admin'e bildirim gönderimi.
- [ ] **36A.4** — DTO ve Swagger dökümantasyonu.
- [ ] **36A.5** — `ENTITY_LABELS` güncellemesi: `contract: 'Sözleşme'`

### 36B — Frontend
- [ ] **36B.1** — `Contracts.jsx` listeleme sayfası:
  - Filtreleme: durum, tür, şirket, tarih aralığı.
  - Renk kodlu durum badge'leri (aktif: yeşil, süresi yaklaşan: sarı, biten: kırmızı).
- [ ] **36B.2** — `ContractForm.jsx` oluşturma/düzenleme formu:
  - PDF sözleşme yükleme desteği.
- [ ] **36B.3** — Dashboard'a sözleşme widget'ı:
  - Süresi yaklaşan sözleşmeler uyarı kartı.

### Kabul Kriterleri
- [ ] Sözleşme CRUD işlemleri çalışıyor.
- [ ] Süresi dolan sözleşmeler için otomatik bildirim gidiyor.
- [ ] Sözleşme PDF dosyası yüklenebiliyor.

---

## Faz 37 — Siber Güvenlik Skorlaması Dashboard'u 🛡️

> **Amaç:** IT danışmanlık verilen müşteri şirketlerin siber güvenlik durumunu gösteren dashboard. Ağ cihazları, yazılım güncellemeleri, güvenlik duvarı durumu gibi metrikleri tek ekranda izleme.
> **Tahmini Süre:** ~3 gün
> **PRD Öncelik:** P1

### 37A — Güvenlik Skoru Modeli
- [ ] **37A.1** — `SecurityAssessment` Prisma modeli:
  ```prisma
  model SecurityAssessment {
    id              String   @id @default(uuid())
    companyId       String
    company         Company  @relation(fields: [companyId], references: [id])
    assessmentDate  DateTime @default(now())
    overallScore    Int      // 0-100 arası güvenlik skoru
    categories      Json     // { firewall: 85, antivirus: 70, updates: 60, ... }
    recommendations String?  // AI önerileri
    assessedBy      String?  // Değerlendiren teknisyen
    createdAt       DateTime @default(now())
    updatedAt       DateTime @updatedAt
  }
  ```
- [ ] **37A.2** — CRUD endpoint'leri ve DTO'ları.
- [ ] **37A.3** — `ENTITY_LABELS` güncellemesi: `securityAssessment: 'Güvenlik Değerlendirmesi'`

### 37B — Skor Hesaplama Mantığı
- [ ] **37B.1** — Kategori bazlı skor hesaplama:
  - **Ağ Güvenliği:** Firewall durumu, VPN, port tarama sonuçları.
  - **Yazılım:** OS güncellemeleri, lisans kontrolleri (Assets modülünden veri çekme).
  - **Erişim Kontrolü:** Parola politikası, MFA durumu.
  - **Yedekleme:** Yedekleme düzeni ve son tarih kontrolü.
  - **Fiziksel Güvenlik:** Kamera, alarm sistemi durumu.
- [ ] **37B.2** — Genel skor = kategori ağırlıklı ortalaması.
- [ ] **37B.3** — AI (Gemini) ile iyileştirme önerileri oluşturma (opsiyonel).

### 37C — Frontend Dashboard
- [ ] **37C.1** — `SecurityDashboard.jsx` sayfası:
  - Genel skor göstergesi (gauge chart veya radial progress).
  - Kategori bazlı skor kartları (renkli: kırmızı < 50, sarı 50-75, yeşil > 75).
  - Geçmiş değerlendirmeler grafiği (trend çizgisi).
  - İyileştirme önerileri listesi.
- [ ] **37C.2** — Şirket listesinde güvenlik skoru badge'i.

### Kabul Kriterleri
- [ ] Şirket bazlı güvenlik değerlendirmesi oluşturulabiliyor.
- [ ] Dashboard'da skor ve kategoriler görsel olarak gösteriliyor.
- [ ] Geçmiş değerlendirme trendi izlenebiliyor.

---

## Faz 38 — Teknisyen Konum Doğrulama (GPS) 📍

> **Amaç:** Saha teknisyenlerinin müşteri lokasyonuna vardığında konum bilgisinin doğrulanması. Servis formları ve ticketlara GPS damgası eklenmesi.
> **Tahmini Süre:** ~2 gün
> **PRD Öncelik:** P1

### 38A — Konum Servisi (Frontend)
- [ ] **38A.1** — `useGeolocation` hook'u oluşturulması:
  - `navigator.geolocation.getCurrentPosition()` ile konum alma.
  - İzin yönetimi ve hata durumları (izin verilmedi, GPS kapalı vb.).
- [ ] **38A.2** — Servis formu oluşturulurken otomatik konum damgası:
  - "📍 Konum Doğrula" butonu → mevcut koordinatlarla damgalama.
  - Harita preview'i (Google Maps / Leaflet embed).

### 38B — Backend Konum Kaydı
- [ ] **38B.1** — `ServiceForm` modeline konum alanları:
  ```
  latitude  Float?
  longitude Float?
  locationVerifiedAt DateTime?
  ```
- [ ] **38B.2** — `Ticket` modeline opsiyonel konum alanları.
- [ ] **38B.3** — Konum verisinin PDF çıktısında gösterilmesi (Harita snapshot veya koordinat metni).

### 38C — Konum Raporlama
- [ ] **38C.1** — Admin panelinde teknisyenlerin son konumlarını gösteren harita görünümü (opsiyonel).
- [ ] **38C.2** — Servis geçmişinde konum bazlı filtreleme.

### Kabul Kriterleri
- [ ] Teknisyen servis formu oluştururken GPS konumunu doğrulayabiliyor.
- [ ] Konum bilgisi form detayında ve PDF'de görünüyor.
- [ ] PWA üzerinden konum doğrulama çalışıyor.

---

## Faz 39 — WhatsApp Workflow Builder & Otomasyon Tasarımcısı 🔄📱

> **Amaç:** Mevcut statik WhatsApp şablon eşleşmelerini (Faz 17B), son kullanıcının (otel yöneticisi) kendi otomasyon akışlarını kurabileceği sürükle-bırak veya adım-adım "workflow" mantığına dönüştürmek.
> **Tahmini Süre:** ~4-5 gün
> **Öncelik:** P1
> **Son Güncelleme:** 2026-03-22 (22:07)

### 39A — Workflow Altyapısı (Backend)
- [x] **39A.1** — `WhatsappWorkflow` ve `WhatsappWorkflowStep` Prisma modelleri oluşturuldu
- [x] **39A.2** — `WorkflowService` — Dinamik Workflow Engine:
  - `executeForEvent()` → trigger event bazlı workflow lookup, step sıralı çalıştırma
  - BullMQ ile delay adımları, condition değerlendirme, send_template action
- [x] **39A.3** — CRUD endpoint'leri: `WorkflowController` (create, update, delete, findAll, getDefaults, test)
- [x] **39A.4** — Default (varsayılan) workflow sistemi: SuperAdmin global default oluşturur, otel kendi override edebilir

### 39A-INT — Eski Rule Sistemi Kaldırıldı & Workflow Entegrasyonu (✅ Tamamlandı 2026-03-22)
- [x] **39A-INT.1** — `guests.service.ts`: `processRuleAndSend` → `WorkflowService.executeForEvent('GUEST_CREATED', ...)`
- [x] **39A-INT.2** — `reservations.service.ts`: `processRuleAndSend` → `WorkflowService.executeForEvent('RESERVATION_CREATED', ...)`
- [x] **39A-INT.3** — `guest-request.service.ts`: Workflow trigger eklendi — `REQUEST_CREATED` + `REQUEST_RESOLVED`
- [x] **39A-INT.4** — `guest-request.module.ts`: `WhatsappModule` import eklendi
- [x] **39A-INT.5** — Frontend eski rule API temizliği: `getRules`, `createRule`, `updateRule`, `deleteRule`, `previewRule` kaldırıldı
- [x] **39A-INT.6** — `WhatsappSettings.jsx` dead rule state/handler/memo temizliği
- [x] **39A-INT.7** — `CRMGuests.jsx` eski `previewRule` önizleme UI kaldırıldı

### 39B — Görsel Workflow Düzenleyici (Frontend)
- [x] **39B.1** — React Flow (`@xyflow/react`) tabanlı workflow builder UI:
  - Tetikleyici seçimi, adım ekleme (condition, delay, send_template, send_notification)
  - Çift tıklama ile node konfigürasyonu, sürükle-bırak pozisyonlama
- [x] **39B.2** — Profesyonel n8n-benzeri sidebar + canvas tasarımı
- [x] **39B.3** — "Akış Sonu" node kaldırıldı, son node'dan düz '+' buton ile adım ekleme
- [x] **39B.4** — Workflow silme (transaction ile steps → workflow sıralı silme)
- [x] **39B.5** — Test Et butonu ile mock data ile workflow testi

### 39C — Örnek Hazır Akışlar (Presets)
- [ ] **39C.1** — Sisteme default workflow şablonlarının eklenmesi:
  - "Hoş Geldin" Akışı (Check-in sonrası).
  - "Hızlı Müdahale" Bildirimi (Acil talep açıldığında personele).
  - "Deneyim Anketi" (Check-out sonrası).
  - "Talep Çözüldü" Geri Bildirimi.

### 39D — Doğrulama & Kalan İşler (⏳ Yarın kontrol edilecek)

#### 🔴 Uçtan Uca Test (Mutlaka yapılmalı)
- [ ] **39D.1** — GUEST_CREATED workflow testi: Workflow oluştur → trigger seç → send_template adımı ekle → şablon eşle → yeni misafir ekle → backend loglarında "Executing workflow" mesajı görülmeli
- [ ] **39D.2** — RESERVATION_CREATED workflow testi: Aynı akış → yeni rezervasyon oluştur → tetiklenme kontrolü
- [ ] **39D.3** — REQUEST_CREATED workflow testi: Aynı akış → yeni talep oluştur → tetiklenme kontrolü
- [ ] **39D.4** — REQUEST_RESOLVED workflow testi: Talebi çöz → tetiklenme kontrolü
- [ ] **39D.5** — Delay (bekleme) adımı testi: 1 dk delay ekle → BullMQ'da job oluşturulduğunu doğrula
- [ ] **39D.6** — Condition (koşul) adımı testi: isVip=true condition ekle → VIP misafir vs normal misafir ile test et

#### 🟡 UI/UX Kontrolleri
- [ ] **39D.7** — Yeni '+' button düzgün çalışıyor mu? (son node'dan uzanan çizgi + daire)
- [ ] **39D.8** — Node silme sonrası isLast doğru aktarılıyor mu? (son node silinince bir önceki '+' göstermeli)
- [ ] **39D.9** — Araya node ekleme (edge üzerindeki '+' buton) hâlâ çalışıyor mu?
- [ ] **39D.10** — Workflow kaydetme stale state sorunu tekrarlıyor mu? (useRef fix'inin doğrulaması)
- [ ] **39D.11** — Workflow silme başarılı mı? (Daha önce FK constraint hatası alınıyordu)

#### 🟠 Eksik Özellikler
- [x] **39D.12** — ✅ `send_notification` adım tipi `NotificationService` ile entegre edildi — admin/staff kullanıcılara gerçek bildirim gönderiliyor (2026-03-23)
- [ ] **39D.13** — `GUEST_CHECKOUT` trigger'ı: Projede checkout flow'u yok, trigger tetiklenemiyor
- [ ] **39D.14** — Workflow builder'da şablon seçildiğinde body/değişken bilgisi gösterilmiyor — değişken eşleme zor
- [ ] **39D.15** — Workflow listesinde default vs company-specific ayrımı net mi?

### Kabul Kriterleri
- [ ] Kullanıcı hiçbir kod yazmadan "Zaman Ayarlı" veya "Şartlı" WhatsApp mesajları kurabiliyor.
- [ ] "Wait" (Bekle) adımı sorunsuz çalışıyor (BullMQ entegrasyonu).
- [ ] Akışlar duraklatılabiliyor (Active/Inactive toggle).
- [ ] Oluşturulan workflow'lar gerçekten tetikleniyor (uçtan uca entegrasyon).

---

## P2 — Uzun Vadeli Özellikler (Future Work)

> Aşağıdaki kalemler uzun vadeli planlarda değerlendirilecektir.

### P2.1 — Proaktif Hatırlatıcılar ⏰
- [ ] Garanti bitiş tarihi yaklaşan varlıklar için otomatik hatırlatma.
- [ ] Periyodik bakım zamanı gelen cihazlar için CRON bazlı bildirim.
- [ ] Sözleşme yenileme hatırlatmaları (Faz 36 ile entegre).
- [ ] Check-out yaklaşan misafirlere anket/yorum hatırlatması.

### P2.2 — Gelişmiş Analitik Dashboard 📊
- [ ] Trend analizi: aylık/yıllık karşılaştırmalı grafikler.
- [ ] Departman performans benchmarkları.
- [ ] Misafir memnuniyet trendleri (anket + yorum korelasyonu).
- [ ] Tahmine dayalı analitik: AI ile talep yoğunluğu tahmini.
- [ ] Özelleştirilebilir dashboard widget'ları (drag & drop).

---

> **Not:** Mobil uygulama (React Native) PRD'de P2 olarak planlanmıştı, ancak PWA (Faz 12) ile bu ihtiyaç karşılandığından yol haritasından çıkarılmıştır.
