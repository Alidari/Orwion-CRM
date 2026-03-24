# Faz 44: Kullanım Kılavuzu & Bilgi Bankası (User Manual)

> **Durum:** ⏳ Planlandı  
> **Öncelik:** Orta  
> **Bağımlılık:** Yok

---

## 🎯 Amaç

Sistemi yeni kullanmaya başlayan otel yöneticileri ve personeli için, modüllerin nasıl çalıştığını, işlemlerin nasıl yapıldığını anlatan interaktif ve modern bir "Yardım Merkezi" (Help Center) oluşturmak.

---

## 📋 Gereksinimler

### 🔍 Akıllı Arama
- Kılavuz içinde konu başlıklarına göre anlık arama (Fuse.js veya basit filter).

### 📂 Kategorizasyon
- **Başlangıç**: Giriş, Şifre İşlemleri, Profil.
- **CRM & Talepler**: Talep oluşturma, atama, durum güncelleme, Kanban kullanımı.
- **WhatsApp**: Mesajlaşma kuralları, otomatik cevaplar, workflow builder kullanımı.
- **Operasyon**: Bar stok yönetimi, demirbaş takibi, anket yönetimi.
- **Yönetim**: Otel ayarları, departman ekleme, personel yetkilendirme.

### 🎥 Görsel Destek
- Adım adım ekran görüntüleri.
- Önemli işlemler için GIF animasyonları veya kısa video rehber linkleri.

### ❓ SSS (FAQ)
- En sık sorulan sorular için akordiyon (Accordion) yapısında hızlı cevaplar.

### 👤 Rol Bazlı İçerik
- Administörlere özel "Sistem Yapılandırma" bölümleri.
- Personele özel "Günlük Operasyon" rehberleri.

---

## 🛠️ Teknik Plan

### Adım 1: Yeni Sayfa Oluşturma
- `frontend/src/pages/UserManual.jsx`
- `/help` veya `/guide` rotası.

### Adım 2: Veri Yapısı
- `frontend/src/constants/manualData.js` içinde JSON formatında dökümantasyon içeriği.
- Markdown desteği (react-markdown) ile içeriklerin kolay yazılması sağlanabilir.

### Adım 3: UI Bileşenleri (Shadcn)
- `Accordion` (SSS için)
- `Tabs` (Kategoriler arası geçiş için)
- `ScrollArea` (Uzun içerikler için yan menü)
- `Input` (Arama için)

### Adım 4: Sidebar Entegrasyonu
- Sidebar'ın en altına "Yardım" veya "Kılavuz" ikonu/butonu eklenmesi.

---

## ✅ Kabul Kriterleri

- [ ] Tüm ana modüller için en az birer rehber yazısı mevcut.
- [ ] Arama fonksiyonu konu başlıklarını bulabiliyor.
- [ ] Tasarım "Glassmorphism" estetiğine ve mobil uyumluluğa sahip.
- [ ] Rol bazlı içerik gizleme/gösterme çalışıyor.
- [ ] "Hızlı Linkler" ile en çok bakılan konulara erişim var.
