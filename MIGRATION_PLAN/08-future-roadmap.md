# Faz 20-24 — Yol Haritası (Sıradaki Fazlar)

Bu fazlar production'a hazırlık ve gelişmiş özellikler için planlanmıştır.

---

## Faz 20 — Loglama ve İzleme (Monitoring & Error Tracking) ✅ Tamamlandı (2026-03-20)

> **Amaç:** Prod ortamında uygulamanın sorunsuz çalıştığından emin olmak; API isteklerini analiz etmek ve sunucu tarafında oluşan yazılımsal/çevresel hataları (Exceptions) anında tespit edebilmek.
> **Tahmini Süre:** ~1 gün

### Nasıl Yapılacak? (Mimari Yaklaşım)
1. **İstek ve Performans Logları (`nestjs-pino`):** Gelen her HTTP isteği, ne kadar sürdüğü (latency), istek gövdesi (body) gibi detayların renkli konsol veya dosya formatında yapılandırılmış JSON logu olarak kaydedilmesi.
2. **Yazılımsal Hata (Exception) Takibi (Sentry / GlitchTip):** Backend ve Frontend tarafında 500 kodu dönen tüm hata ve "Unhandled Exception" senaryolarında, hatanın satırı, kullanıcı bilgileri ve stack-trace ile birlikte kayıt edilmesi. Sentry veya açık kaynak muadili GlitchTip kullanılacak.

### 20A — Gelişmiş Loglama (Pino)
- [x] **20A.1** — Backend projesine `nestjs-pino` ve `pino-http` paketlerinin kurulması.
- [x] **20A.2** — `main.ts` ve global Logger modülünün Pino ile güncellenmesi.
- [x] **20A.3** — Prod (canlı) ortam için konsola basılan logların düzenli formata sokulup (Log rotation) izlenmeye hazır hale getirilmesi.

### 20B — İzleme ve Hata Takip (Sentry / GlitchTip)
- [x] **20B.1** — Backend'e `@sentry/nestjs` ve `@sentry/node` pakedinin kurulması.
- [x] **20B.2** — NestJS'teki `GlobalExceptionFilter` içine (hata yakalayıcı blok) Sentry üzerinden log gönderim katmanının eklenmesi.
- [x] **20B.3** — Frontend'e `@sentry/react` eklenmesi ve ErrorBoundary yapılandırması.
- [x] **20B.4** — `.env` dosyalarına `SENTRY_DSN` ve `SENTRY_ENVIRONMENT` eklenmesi.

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
- [x] **21A.1** — `docker-compose.yml` dosyasına `redis` servisinin (imajının) eklenmesi ve projede çalıştırılması.
- [x] **21A.2** — Backend tarafına `@nestjs/bullmq` ve `bullmq` paketlerinin dahil edilmesi.
- [x] **21A.3** — `app.module.ts` içine BullMQ Redis konfigürasyonunun global olarak tanıtılması.

### 21B — Yeni Worker'ların (Kuyrukların) Yazılması
- [x] **21B.1** — `WhatsappQueue`: Yeni misafir veya rezervasyon onay mesajları için olan uzun süren WhatsApp API isteklerini taşıyan kuyruk sınıfının (Consumer/Processor) tasarlanması.
- [x] **21B.2** — `TranslationQueue`: Yeni Guest Request oluşturulduğunda metinlerin AI (LLM) tarafından çevrilmesi işlemlerini yapan asenkron task'ın oluşturulması.
- [ ] **21B.3** — `ReportExportQueue`: İleride yapılacak olan PDF veya Excel toplu veri çıktı işlemlerinin arka plana paslanıp, bittiğinde kullanıcıya bildirim atacak yapının kurgulanması.

### 21C — Sistemin Kuyruklara Bağlanması (Refactor)
- [x] **21C.1** — Mevcut `GuestRequestsService` ve `GuestsService` içerisindeki blocking (bekleten) await'li `this.translationService.translate(...)` ve `this.whatsappService.send(...)` işlemlerinin ilgili `this.whatsappQueue.add(...)` metodlarıyla değiştirilmesi.

### 21D — Queue Monitörü (Bull-Board)
- [x] **21D.1** — Arka planda hangi task'ın fail olduğu (başarısız), hangisinin başarılı bittiği veya sırada beklediğini görebilmek adına NestJS üzerine açık kaynaklı `@bull-board/nestjs` arayüzünün (örneğin `/admin/queues` adresinde) entegre edilmesi.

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

---

## Faz 24 — Demo Hesap & Sandbox Sistemi

> **Amaç:** Potansiyel müşteri otellerin sistemi gerçek verilerle bozma endişesi olmadan, tamamen dolu ve gerçekçi demo verileriyle deneyimlemesi. Demo hesapların ve verilerinin otomatik geçerlilik süresi olacak, süresi dolanlar temizlenecek. SuperAdmin görünümünde demo hesaplar varsayılan olarak gizli tutulacak.
> **Tahmini Süre:** ~3-4 gün

### Temel Prensipler

- Demo şirket kaydı `isDemo: true` bayrağını taşır.
- Demo hesapların `demoExpiresAt` (DateTime) alanı vardır; varsayılan: 14 gün.
- SuperAdmin, ana görünümde/listelerinde demo şirketleri **varsayılan olarak görmez**. Özel filtre açıldığında görür.
- Demo veriler (misafirler, talepler, rezervasyonlar vb.) sahte ama gerçekçi Türkçe verilerden oluşan bir havuzdan seed edilir.
- Demo hesap süresi dolduğunda veriler otomatik silinir (CRON job).
- Demo admin kullanıcısı sisteme giriş yapıp tüm modülleri deneyimleyebilir.

---

### 24A — Veritabanı Değişiklikleri

- [ ] **24A.1** — `Company` modeline `isDemo Boolean @default(false)` ve `demoExpiresAt DateTime?` alanları eklenmesi.
- [ ] **24A.2** — Migration çalıştırılması: `npx prisma migrate dev --name add_demo_company_fields`
- [ ] **24A.3** — `TenantHelper.applyCompanyFilter` güncellenmesi: `super_admin` varsayılan sorgularına `isDemo: false` filtresi eklenmesi. (Demo görmek için özel `?includeDemo=true` parametresi verilmeli.)

---

### 24B — Demo Hesap Oluşturma API'si

- [ ] **24B.1** — `POST /api/demo/create` endpoint'i (`super_admin` yetkili):
  - Giriş: `{ hotelName, adminEmail, adminName, durationDays? }` (varsayılan 14 gün)
  - İşlem: Yeni `Company` (`isDemo: true`, `demoExpiresAt` set) oluşturur.
  - Yeni `admin` rolünde kullanıcı oluşturur (rastgele güçlü şifre + e-posta gönderimi opsiyonel).
  - `DemoSeedService` çağrılır → demo verileri otomatik yüklenir.
  - Yanıt: `{ companyId, adminEmail, adminPassword, expiresAt }`

- [ ] **24B.2** — `DELETE /api/demo/:companyId/cleanup` endpoint'i (`super_admin`):
  - Manuel demo şirketi ve tüm verilerini siler.
  - Cascade delete sırası: Tickets → GuestRequests → Guests → Users → Company.

- [ ] **24B.3** — `GET /api/demo/list` endpoint'i:
  - Tüm demo şirketleri, son kullanma tarihleri ve durumlarıyla listeler.

---

### 24C — Demo Veri Havuzu (Seed Service)

- [ ] **24C.1** — `DemoSeedService` oluşturulması (`src/demo/demo-seed.service.ts`).
  Aşağıdaki gerçekçi Türkçe verileri seed eder:

  **Misafirler (10 kayıt):**
  - Ali Yılmaz — Oda 101, check-in bugün, check-out +5 gün
  - Ayşe Kaya — Oda 205, check-in -2 gün, check-out +3 gün
  - Mehmet Demir — Oda 312, VIP misafir
  - Fatma Çelik — Oda 118, honeymoon paketi
  - ... (6 adet daha)

  **Servis Talepleri / Ticketlar (8 kayıt):**
  - "Oda 101 kliması çalışmıyor" — Teknik, Açık
  - "205 numaralı odanın WiFi şifresi lütfen" — Bilgi, Kapandı
  - "Havlu isteği — Oda 312" — Housekeeping, Devam Ediyor
  - ... (5 adet daha)

  **Misafir İstekleri (5 kayıt):**
  - Havuz başı masa rezervasyonu
  - Oda servisi — kahvaltı
  - Transfer talebi — havalimanı

  **A la Carte Rezervasyonlar (6 kayıt):**
  - Lobby restoran, 2 kişilik, 20:00
  - Teras, 4 kişilik, 19:30

  **Bar Stok Girişi (demo bar verileri)**

  **Anket (1 aktif anket):**
  - "Konaklama Memnuniyeti Anketi" — 5 soru

  **Bildirimler (3 adet örnek bildirim)**

- [ ] **24C.2** — Seed verileri sabit bir JSON/TypeScript dosyasında tutulur (`src/demo/demo-data.ts`) → kolay güncellenebilir veri havuzu.

---

### 24D — Otomatik Temizleme (CRON Job)

- [ ] **24D.1** — `@nestjs/schedule` paketi eklenmesi.
- [ ] **24D.2** — `DemoCleanupService` oluşturulması:
  - Her gün gece 02:00'de çalışır (`@Cron('0 2 * * *')`).
  - `demoExpiresAt < now()` olan şirketleri bulur.
  - Cascade sırasıyla tüm verileri siler.
  - Log atar: `"Demo hesap [companyId] temizlendi."`

---

### 24E — SuperAdmin Arayüzü

- [ ] **24E.1** — `Companies.jsx` (veya Ayarlar) sayfasına "Demo Hesap Oluştur" butonu eklenmesi (sadece `super_admin`):
  - Açılır form: Otel Adı, Admin E-posta, Admin Adı, Süre (gün).
  - Başarıda: giriş bilgilerini gösteren dialog (kopyalanabilir).

- [ ] **24E.2** — Şirket listesine demo filtresi eklenmesi:
  - Varsayılan: `isDemo: false` → demo hesaplar gizli.
  - Toggle "Demo Hesapları Göster" → `isDemo: true` olanlar sarı badge ile listelenir.
  - Demo şirket satırında: kalan gün sayısı, "Temizle" butonu.

- [ ] **24E.3** — Dashboard istatistiklerinde demo verilerinin hariç tutulması:
  - `DashboardService` sorgularına `company.isDemo: false` filtresi eklenmesi.

---

### Kabul Kriterleri

- [ ] Demo hesap oluşturulduğunda admin kullanıcısı sisteme girip tüm modülleri görebilir.
- [ ] Demo veriler gerçekçi ve Türkçe'dir; sistemin nasıl çalıştığını net gösterir.
- [ ] SuperAdmin ana listesinde demo şirketler **görünmez** (varsayılan).
- [ ] SuperAdmin "Demo Göster" toggleını açınca demo şirketler sarı badge ile görünür.
- [ ] 14 gün sonra (veya belirlenen süre) CRON job verilerini otomatik temizler.
- [ ] Dashboard istatistikleri demo verilerden etkilenmez.
- [ ] `POST /api/demo/create` ile 1 API çağrısında tam dolu demo ortam hazır.

---

## Faz 25 — Zamanlanmış Raporlama & PDF Çıktısı

> **Amaç:** Otel yöneticilerine ve belirli personele haftalık/aylık/yıllık veya özel tarih aralıklı otomatik raporların e-posta ile gönderilmesi ve frontend'deki PDF çıktısı sorunlarının giderilmesi.
> **Tahmini Süre:** ~3 gün

### Temel Prensipler

- Raporlar belirli kullanıcılara (admin veya seçili çalışanlar) otomatik olarak e-posta ile gönderilir.
- Raporlar haftalık (Pazartesi 08:00), aylık (1. gün 08:00), yıllık (1 Ocak) çalışır.
- CustomReport: kullanıcı istediği tarih aralığını seçip anlık PDF indirebilir.
- Super admin hangi otelin hangi kullanıcısına hangi raporu göndereceğini ayarlayabilir.
- **Frontend PDF çıktısı mevcut durumda çalışmıyor → öncelikli düzeltilmeli (BUG).**

---

### 25A — PDF Çıktısı Bug Düzeltmesi (ÖNCELİKLİ) 🐛

- [x] **25A.1** — Frontend'deki PDF export soruşturulması: hangi sayfa/bileşen hangi kütüphaneyle (`window.print`, `html2pdf`, `jsPDF` vb.) çalışıyor, neden başarısız olduğu belirlenmesi.
- [x] **25A.2** — Backend'de server-side PDF oluşturulması (`@nestjs/serve-static` + `Puppeteer` veya `pdfkit`): Frontend yerine backend headless tarayıcı ile sayfayı render edip PDF döndürmesi. Bu yöntem daha güvenilir ve tutarlı çıktı verir.
- [x] **25A.3** — `GET /api/reports/:type/pdf?companyId=&startDate=&endDate=` endpoint'i: backend HTML → PDF dönüşümü yapıp `application/pdf` olarak stream eder, frontend sadece indirir.
- [x] **25A.4** — **PDF Logo & WebP Desteği:** `sharp` kütüphanesi ile WebP formatındaki logoların otomatik PNG'ye dönüştürülerek PDF'e eklenmesi.

---

### 25B — Rapor İçerikleri

Her rapor şunları içerir:

| Rapor Bölümü | İçerik |
|---|---|
| **Talep Özeti** | Açık/kapalı/bekleyen talep sayıları, ortalama çözüm süresi |
| **Misafir Aktivitesi** | Giriş/çıkış, konaklayan misafir sayısı, VIP misafirler |
| **A la Carte Rezervasyonlar** | Restoran doluluk, iptal oranı |
| **Anket Sonuçları** | Ortalama memnuniyet skoru, en çok şikayet edilen alan |
| **Stok / Bar** | Hareketler, kritik stok seviyeleri |
| **İşlem Geçmişi Özeti** | Audit log: en çok değişiklik yapan kullanıcı, değiştirilen kayıt sayısı |

---

### 25C — Backend Raporlama Servisi

- [ ] **25C.1** — `ReportService` oluşturulması (`src/reports/report.service.ts`):
  - `generateSummary(companyId, startDate, endDate)` → tüm modüllerden veri çekip JSON rapor nesnesi döndürür.
  - `generatePdf(reportData)` → HTML template → Puppeteer → Buffer → `application/pdf`.

- [ ] **25C.2** — `GET /api/reports/summary` endpoint'i:
  - Query: `?period=weekly|monthly|yearly|custom&startDate=&endDate=&companyId=`
  - JSON rapor verisi döner (frontend chart/tablo için).

- [ ] **25C.3** — `GET /api/reports/pdf` endpoint'i:
  - Aynı parametrelerle PDF stream döner.
  - `Content-Disposition: attachment; filename="rapor-2026-03.pdf"`

---

### 25D — Zamanlanmış Otomatik Gönderim (CRON)

- [ ] **25D.1** — `ReportSchedulerService` oluşturulması (`@nestjs/schedule` — Faz 24'te eklenecek):

  ```
  Haftalık  → @Cron('0 8 * * 1')    — Her Pazartesi 08:00
  Aylık     → @Cron('0 8 1 * *')    — Her ay 1. gün 08:00
  Yıllık    → @Cron('0 8 1 1 *')    — Her yıl 1 Ocak 08:00
  ```

- [ ] **25D.2** — `ReportSubscription` modeli (`schema.prisma`):
  ```prisma
  model ReportSubscription {
    id        String   @id @default(uuid())
    companyId String
    userId    String   // Alıcı kullanıcı
    period    String   // weekly | monthly | yearly
    isActive  Boolean  @default(true)
    createdAt DateTime @default(now())
  }
  ```

- [ ] **25D.3** — E-posta Gönderimi: aboneliği aktif kullanıcılara PDF ek olarak e-posta gider.
  - E-posta servisi: mevcut `@nestjs-modules/mailer` veya `nodemailer`.
  - Konu: `"[Orwion CRM] Aylık Rapor — Mart 2026"`

---

### 25E — Frontend Raporlama Arayüzü

- [ ] **25E.1** — `Reports.jsx` sayfası (mevcut `Faz 18` sayfası varsa güncellenir):
  - Period seçici: Haftalık / Aylık / Yıllık / Özel (tarih picker).
  - Dashboard benzeri kartlar: toplam talep, memnuniyet skoru, misafir sayısı vb.
  - `PDF İndir` butonu → `GET /api/reports/pdf` çağırır, browser'da dosya indirir.

- [ ] **25E.2** — `ReportSubscriptions.jsx` (admin için):
  - Hangi kullanıcı hangi periyotta rapor alsın? Checkbox seçimi.
  - `POST /api/reports/subscriptions` ile kaydedilir.

---

### Kabul Kriterleri

- [ ] Frontend PDF butonu → dosya başarıyla indirilir (backend server-side render).
- [ ] Haftalık CRON çalıştığında abonelere PDF e-posta gider.
- [ ] Custom tarih seçiminde anlık PDF oluşturulur ve indirilir.
- [ ] Super admin, otel bazında rapor aboneliği yönetebilir.

---

## Faz 26 — Gerçek Zamanlı Bildirim (WebSocket) & Ses Entegrasyonu 🔔

> **Amaç:** Mevcut "Fetching notifications..." polling mantığını iptal edip, Socket.io (WebSocket) üzerinden anlık push bildirimlerine geçmek. Bildirim geldiğinde sesli uyarı sağlamak.
> **Tahmini Süre:** ~2 gün

### Temel Prensipler

- API'ye sürekli `GET /notifications` atmak yerine, backend frontend'e bildirim fırlatır (push).
- Backend, bildirimleri kaydettikten hemen sonra Socket Gateway üzerinden ilgili `userId` / `companyId` odalarına (room) bildirimi iletir.
- Frontend'de bildirim alındığında tarayıcıda kısa, profesyonel bir "ding/pop" sesi (`useAudio`) çalınır.

---

### 26A — Backend Socket.io Gateway

- [ ] **26A.1** — `NotificationGateway` oluşturulması (`@nestjs/websockets` ile). Faz 11'deki `WhatsappGateway` gibi, ancak genel bildirimler için.
- [ ] **26A.2** — Kullanıcı bağlandığında (JWT auth ile) kendi `companyId` ve `userId` odalarına katılması.
- [ ] **26A.3** — `NotificationService` üzerinden bildirim oluşturulduğunda (`create` metodu içinde): `this.notificationGateway.server.to(userId).emit('new-notification', data)` şeklinde yayın (emit) yapılması.

---

### 26B — Frontend WebSocket Client & Ses

- [ ] **26B.1** — Tarayıcıda `socket.io-client` ile backend'e bağlanılması, `new-notification` event'inin dinlenmesi.
- [ ] **26B.2** — Mevcut `useEffect` polling (`setInterval`) yapısının silinmesi!
- [ ] **26B.3** — Bildirim geldiğinde React state'e (bildirim listesine) eklenmesi ve toast/popover olarak gösterilmesi.
- [ ] **26B.4** — `sounds/notification.mp3` dosyasının projeye eklenmesi ve bildirim socket'ten düştüğü an çalınması (`new Audio()` veya react-use `useAudio`). Kapanabilir/kısılabilir bir ses ayarı (Ayarlar modülünde "Bildirim Sesleri" toggle'ı).

---

### Kabul Kriterleri

- [ ] Tarayıcının Network tabındaki sürekli `GET /api/notifications` istekleri (polling) kaybolmuş olmalı.
- [ ] Teknik servis/resepsiyon bir talep güncellediğinde, diğer sekmedeki admin'e anında "ping" sesi eşliğinde bildirim düşmeli.
- [ ] Sesler modern ve rahatsız etmeyen türde (soft pop) olmalı.

 ---
 
 ## Faz 27 — Misafir Yorum Entegrasyonları (Google, TripAdvisor & OTA) 🌟
 
 > **Amaç:** Manuel girilen yorumlar yerine, Google Business ve TripAdvisor gibi platformlardaki gerçek misafir yorumlarının otomatik olarak sisteme çekilmesi, analiz edilmesi ve raporlanması.
 > **Tahmini Süre:** ~3-4 gün
 
 ### 27A — Google Business Profile (Places API) Entegrasyonu
 - [ ] **27A.1** — Google Cloud Console üzerinden Places API erişiminin yapılandırılması.
 - [ ] **27B.1** — Otelin Google Place ID'sinin şirket ayarlarına (`Company` modeli) eklenmesi.
 - [ ] **27C.1** — Periyodik olarak (CRON) Google üzerinden yeni yorumları çeken servisin yazılması.
 
 ### 27B — TripAdvisor & Diğer Platformlar
 - [ ] **27B.1** — TripAdvisor Content API entegrasyonu (mümkünse) veya dış kaynaklı "Review Aggregator" servisleri ile bağlantı.
 - [ ] **27B.2** — Farklı platformlardaki yorumların tek bir formata (`Review` modeli) dönüştürülerek kaydedilmesi.
 
 ### 27C — Otomatik Duygu Analizi (Sentiment Analysis)
 - [ ] **27C.1** — Gelen yorumların metinlerinin AI (Gemini) üzerinden analiz edilerek "Pozitif / Negatif / Nötr" olarak etiketlenmesi.
 - [ ] **27C.2** — Çok düşük puanlı (1-2 yıldız) yorumlar dütüldüğünde yöneticilere anlık bildirim (WhatsApp/Email) atılması.
 
 ### 27D — Yorum Dashboard & Yanıtlama Desteği
 - [ ] **27D.1** — Frontend'de tüm platformlardaki yorumların izlenebileceği merkezi bir panel.
 - [ ] **27D.2** — AI desteğiyle yorumlara taslak yanıtlar oluşturma özelliği.
 
 ---

 ---
 
 ## Faz 28 — Merkezi E-posta Servisi & Otomasyon (Mail Infrastructure) ��
 
 > **Amaç:** Şifre sıfırlama, rapor gönderimi ve pazarlama mailleri gibi tüm e-posta trafiğinin profesyonel bir altyapıyla yönetilmesi.
 > **Tahmini Süre:** ~2 gün
 
 ### 28A — E-posta Altyapısı (SMTP / SDK)
 - [ ] **28A.1** — Backend'e @nestjs-modules/mailer ve nodemailer paketlerinin kurulması.
 - [ ] **28B.1** — SMTP (Gmail/Outlook) veya kurumsal servis (Resend/SendGrid/AWS SES) entegrasyonu.
 - [ ] **28C.1** — Mail gönderim işlemlerinin kuyruğa (EmailQueue) bağlanması (Arka plan servisi).
 
 ### 28B — Dinamik Şablon Yönetimi (Templates)
 - [ ] **28B.1** — Handlebars (.hbs) veya EJS şablon motoru ile dinamik HTML mail şablonlarının oluşturulması.
 - [ ] **28B.2** — Orwion CRM markalı kurumsal mail header/footer tasarımı.
 
 ### 28C — Sistem Otomasyonları
 - [ ] **28C.1** — **Şifre Sıfırlama:** "Şifremi Unuttum" akışı için mail gönderimi.
 - [ ] **28C.2** — **Yeni Kayıt:** Yeni personellere giriş bilgilerinin mail ile iletilmesi.
 - [ ] **28C.3** — **Rapor Gönderimi:** Haftalık/Aylık PDF raporlarının otomatik eklenip gönderilmesi (Faz 25 ile entegre).
 - [ ] **28C.4** — **Teklif Hazır:** Müşteriye teklifin PDF linkiyle birlikte mail olarak gönderilmesi.
 
 ---

 ---
 
 ## Faz 29 — Elektra PMS/CRM Entegrasyonu (Hospitality Sync) 🏨🔄
 
 > **Amaç:** Otellerin kullandığı ana sistem olan Elektra ile Orwion CRM'in tam senkronizasyonunu sağlamak. Misafir verilerinin, rezervasyon durumlarının ve harcamaların çift taraflı akışı.
 > **Tahmini Süre:** ~4-5 gün
 
 ### 29A — Altyapı ve Bağlantı (Connectivity)
 - [ ] **29A.1** — Elektra web servis (SOAP/REST) dökümantasyonuna göre entegrasyon katmanının kurulması.
 - [ ] **29B.1** — Şirket bazlı Elektra API Key, Şube Kodu ve Kullanıcı bilgilerinin güvenli saklanması.
 
 ### 29B — Veri Senkronizasyonu (Sync Logic)
 - [ ] **29B.1** — **Misafir Profilleri:** Elektra'daki misafir kartlarının Orwion CRM'e çekilmesi (`Guests` tablosu).
 - [ ] **29B.2** — **Rezervasyonlar:** Anlık rezervasyon durumlarının (In-house, Check-out vb.) otomatik güncellenmesi.
 - [ ] **29B.3** — **Oda Bilgileri:** Elektra'dan çekilen oda numaralarının sistemle eşleştirilmesi.
 
 ### 29C — Operasyonel Otomasyon
 - [ ] **29C.1** — **Otomatik Karşılama:** Elektra'da "Check-in" yapıldığı anda misafire WhatsApp üzerinden "Hoş geldiniz" mesajı atılması.
 - [ ] **29C.2** — **Check-out Anketi:** Elektra'dan "Check-out" bilgisi geldiğinde misafire otomatik memnuniyet anketi gönderilmesi.
 - [ ] **29C.3** — **Taleplerin İletilmesi:** Orwion üzerinden açılan teknik servis veya temizlik taleplerinin Elektra "Hızlı İşletme" veya "Housekeeping" ekranına paslanması.
 
 ---

## Faz 30 — Personel WhatsApp Bildirim & İki Yönlü İletişim 📲🔄

> **Amaç:** Departman elemanlarına (teknik servis, kat hizmetleri, resepsiyon vb.) telefon numarası tanımlayarak, bir talep atandığında WhatsApp üzerinden otomatik bildirim göndermek. Atanan personel WhatsApp üzerinden cevap verebilecek, talep durumunu (çözüldü, devam ediyor vb.) güncelleyebilecek.
> **Tahmini Süre:** ~3-4 gün

### 30A — Personel Telefon Numarası Yönetimi
- [ ] **30A.1** — `User` modeline `phone` alanı eklenmesi (Prisma migration).
- [ ] **30A.2** — Kullanıcı yönetimi arayüzüne (Users sayfası) telefon numarası girişi eklenmesi.
- [ ] **30A.3** — Departman bazlı personel listesinde telefon numarasının gösterilmesi.

### 30B — Talep Atama → WhatsApp Bildirim
- [ ] **30B.1** — Talep bir personele atandığında (assign) otomatik WhatsApp mesajı gönderimi:
  - Mesaj içeriği: Talep detayı, oda numarası, misafir adı, öncelik seviyesi.
  - WhatsApp Template kullanımı (Twilio onaylı template).
- [ ] **30B.2** — Atama bildirimi kuyruğa (BullMQ `whatsapp-staff-notify` queue) eklenmesi.
- [ ] **30B.3** — Gönderim durumunun (delivered, read) takibi ve CRM'de gösterilmesi.

### 30C — WhatsApp Üzerinden Yanıt & Durum Güncelleme
- [ ] **30C.1** — Personelin WhatsApp'tan gelen yanıtlarını webhook ile yakalama:
  - Yanıt mesajını ilgili talebe "personel notu" olarak ekleme.
- [ ] **30C.2** — Komut bazlı durum güncelleme (personel WhatsApp'tan yazarak):
  - `/çözüldü` veya `✅` → Talebi "resolved" yapma.
  - `/devam` veya `⏳` → Talebi "in_progress" yapma.
  - `/bilgi [mesaj]` → Misafire geri bildirim gönderme.
- [ ] **30C.3** — AI destekli doğal dil anlama: Personelin serbest metin yanıtlarından niyet çıkarma (ör. "Tamam hallettim" → status: resolved).

### 30D — Misafir ↔ Personel İki Yönlü Akış
- [ ] **30D.1** — Misafir WhatsApp'tan talep açtığında → Atanan personele bildirim.
- [ ] **30D.2** — Personel WhatsApp'tan yanıt verdiğinde → Misafire durum güncellemesi.
- [ ] **30D.3** — CRM panelinde tüm WhatsApp konuşma geçmişinin (misafir + personel) görüntülenmesi.

### Kabul Kriteri
- [ ] Personel telefon numarası sisteme girilebiliyor.
- [ ] Talep atandığında personele WhatsApp bildirimi gidiyor.
- [ ] Personel WhatsApp'tan yanıt vererek talebi güncelleyebiliyor.
- [ ] Misafir, talebinin durumu değiştiğinde WhatsApp'tan bilgilendiriliyor.

---

## Faz 31 — Akıllı WhatsApp Template Sistemi (AI-Driven Template Engine) 🤖📋

> **Amaç:** WhatsApp Business API'nin 24 saatlik mesaj penceresinin dışına çıkıldığında (misafir 24+ saat önce son mesajını yazdıysa), AI'ın mevcut onaylı template'lere bakıp uygun olanı seçmesini; hiçbiri uygun değilse otomatik yeni bir template oluşturmasını sağlamak.
> **Tahmini Süre:** ~2-3 gün

### Problem

WhatsApp Business API gereği, misafirin son mesajından 24 saat geçmişse **yalnızca Twilio/Meta onaylı template** gönderilebilir. Mevcut `sendMessageSmart()` pencereyi kontrol ediyor ancak "uygun template seç veya oluştur" mantığı henüz yok.

### Hedef Akış

```
sendMessageSmart() → 24h aşıldı
  └─ AI: Mevcut onaylı template'lere bak
       ├─ Uygun varsa → değişkenleri doldur → gönder ✅
       └─ Uygun yoksa → Gemini ile yeni template oluştur
               └─ Twilio'ya draft gönder (PENDING)
               └─ Mesajı Bull queue'da beklet
               └─ Template onaylanınca → otomatik gönder ✅
```

### 31A — AI Template Seçici (Template Matcher)
- [ ] **31A.1** — `TemplateMatcherService`: Gemini ile mevcut onaylı template'lerden en uygununu seçer.
- [ ] **31A.2** — Seçilen template değişkenlerini (`{{1}}`, `{{2}}`) mesaj içeriğinden otomatik doldurur.

### 31B — AI Template Oluşturucu (Template Generator)
- [ ] **31B.1** — `TemplateGeneratorService`: Uygun template yoksa Gemini ile Twilio kurallarına uygun yeni içerik üretir.
- [ ] **31B.2** — Üretilen template Twilio Content API'ye draft olarak gönderilir, DB'de `PENDING` kaydedilir.
- [ ] **31B.3** — Bekleyen mesaj Bull queue'ya (delayed job) eklenir; `TemplateStatusPoller` her 30 dakikada onay kontrol eder.

### 31C — Template Onay Webhook'u
- [ ] **31C.1** — `POST /api/integrations/whatsapp/template-status` — Twilio onay bildirimi.
- [ ] **31C.2** — `APPROVED` → DB güncellenir, bekleyen mesajlar anında gönderilir.
- [ ] **31C.3** — `REJECTED` → Admin'e bildirim, mesaj iptal edilir.

### 31D — Admin Arayüzü
- [ ] **31D.1** — `WhatsAppTemplates.jsx`'e "AI Önerisi" butonu: mesaj metni girince Gemini taslak template üretir.
- [ ] **31D.2** — "24h penceresi kapalı, template onayı bekleniyor" durumu admin panelinde görünür.

### Kabul Kriterleri
- [ ] 24h aşıldığında AI önce mevcut onaylı template'leri tarar, uygunsa kullanır.
- [ ] Uygun yoksa AI yeni template oluşturur, Twilio onayı bekler, onaylanınca gönderir.
- [ ] Bekleyen / reddedilen template durumları admin panelinde görünür.

---
