# Orwion Teknoloji İş Yönetim Portalı - PRD

## Proje Özeti
Orwion Teknoloji için kapsamlı bir iş yönetimi, otel CRM ve müşteri portalı uygulaması.

## Uygulanan Özellikler (v1.2 - 29 Ocak 2026)

### Menü Yapısı

```
📊 Dashboard

🖥️ IT Danışmanlık
   ├── Servis Talepleri
   ├── Varlık Yönetimi
   ├── Teklifler
   ├── Servis Formları
   ├── Şirketler
   └── Kullanıcılar

🏨 CRM
   ├── Misafirler (Hoşgeldin WhatsApp)
   ├── Talepler (AI Çeviri)
   └── Departmanlar
       ├── Ön Büro
       ├── Servis
       ├── Teknik
       ├── HK (Housekeeping)
       └── Bilgi İşlem

🍺 Bar Stok
   ├── Lobby Bar
   ├── Servis Bar
   ├── Vitamin Bar
   ├── Havuz Bar
   ├── Plaj Bar
   ├── Amfi Bar
   └── Teras Bar

👥 Guestrelation
   ├── A la Carte Rezervasyon
   ├── Anketler
   └── Yorumlar (Google, TripAdvisor, HolidayCheck)

⚙️ Yönetim
   ├── Ayarlar
   └── Raporlar
```

### Core Modüller

#### 1. Varlık & Garanti Yönetimi
- Zayıf akım sistemleri, ağ cihazları ve yazılım lisansları takibi
- Her şirket için kurulum tarihleri ve otomatik garanti süresi hesaplaması
- Garanti durumu: Aktif, Bitiyor, Bitti
- Kategori filtreleme: Ağ Cihazı, Yazılım, Zayıf Akım, Diğer

#### 2. Servis Talebi Sistemi (Ticketing)
- Müşteriler fotoğraf/açıklama ile talep oluşturabilir
- Admin teknisyen atayabilir
- Durum takibi: Beklemede, Atandı, Devam Ediyor, Tamamlandı, İptal
- Öncelik seviyeleri: Düşük, Orta, Yüksek, Acil

#### 3. Dijital Servis Formları
- Ekran üzerinde dijital imza özelliği
- Canvas tabanlı imza çizimi
- Form arşivi ve durum takibi

#### 4. Teklif Sistemi (Quotation)
- Kalem bazlı profesyonel teklifler (ürün/işçilik/hizmet)
- İndirim ve KDV hesaplaması
- Durum takibi: Taslak, Gönderildi, Onaylandı, Reddedildi

#### 5. Kullanıcı & Şirket Yönetimi
- Şirket profilleri oluşturma
- Müşteri kullanıcıları oluşturma ve portal davetleri
- Rol tabanlı erişim: Admin, Teknisyen, Müşteri

#### 6. Dashboard
- Admin: Aktif talepler, bekleyen teklifler, aylık performans
- Müşteri: Aktif servisler, cihaz durumu, garanti uyarıları

#### 7. Hotel CRM Modülü (YENİ - v1.1)
- **Misafir Talep Yönetimi**: Manuel veya WhatsApp/Telefon/E-posta kaynaklı talep oluşturma
- **AI Destekli Çeviri**: Yabancı dildeki mesajlar otomatik Türkçeye çevrilir (Claude Sonnet 4 ile)
- **Departman Yönlendirme**: 6 departman - Teknik, Resepsiyon, Mutfak, Housekeeping, Yönetim, Diğer
- **Öncelik Seviyeleri**: Düşük, Orta, Yüksek, Acil
- **Durum Takibi**: Beklemede, İşlemde, Çözüldü, İptal
- **Talep Atama**: Personele talep atama
- **Raporlama**: Günlük/Haftalık/Aylık rapor özeti, departman ve öncelik dağılımı, ortalama çözüm süresi
- **WhatsApp Bildirimleri**: Misafire otomatik WhatsApp mesajları (talep alındı, işleme alındı, çözüldü) - Twilio API ile

### Teknik Mimari
- **Frontend**: React 19 + Tailwind CSS + Shadcn/UI
- **Backend**: FastAPI + Motor (Async MongoDB)
- **Database**: MongoDB
- **Auth**: JWT tabanlı kimlik doğrulama
- **AI Integration**: emergentintegrations + Claude Sonnet 4 (çeviri için)

### Marka Renkleri
- Primary: #66a345 (Orwion Green)
- Secondary: #1B3A57 (Navy)
- Accent: #2C3E50 (Anthracite Grey)

### API Endpoints
- `/api/auth/*` - Kimlik doğrulama
- `/api/companies/*` - Şirket CRUD
- `/api/users/*` - Kullanıcı yönetimi
- `/api/assets/*` - Varlık yönetimi
- `/api/tickets/*` - Servis talepleri
- `/api/proposals/*` - Teklifler
- `/api/service-forms/*` - Servis formları
- `/api/notifications/*` - Bildirimler
- `/api/dashboard/stats` - Dashboard istatistikleri
- `/api/crm/requests` - CRM Misafir Talepleri (YENİ)
- `/api/crm/stats` - CRM İstatistikleri (YENİ)

## Backlog (P0 - Öncelikli)
- Dijital İmza - Servis Formu'na ekran üzeri imza ekleme
- PDF rapor oluşturma (Servis Formları, Teklifler)
- Excel dışa aktarma (Varlık listesi, Servis geçmişi)

## Backlog (P1 - Sonraki Aşama)
- Push bildirimler
- CRM WhatsApp Entegrasyonu
- Barkod okuma özelliği
- Konum doğrulama (teknisyen için)
- Siber güvenlik skorlaması dashboard'u
- Sözleşme yönetimi modülü

## Backlog (P2)
- Mobil uygulama (React Native)
- Hotel PMS Entegrasyonu
- Proaktif hatırlatıcılar
- Gelişmiş raporlama

## Test Durumu
- Backend: 100% (40+ test başarılı)
- Frontend: 100% (Tüm major işlevler çalışıyor)
- CRM Module: 100% (20/20 test başarılı)
