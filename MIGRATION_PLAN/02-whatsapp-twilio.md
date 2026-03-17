# Faz 11 — WhatsApp & Twilio Entegrasyonu (Tamamlandı ✅)

---

## Faz 11 — Gelişmiş İletişim & Twilio Entegrasyonu

> **Amaç:** Tam kapsamlı WhatsApp CRM ve İletişim Merkezi oluşturulması. Twilio 24-saat kuralı yönetimi, şablon mesajlar ve çift yönlü sohbet geçmişi.
> **Tahmini Süre:** ~2-3 gün
> **Güncel Durum:** Faz 1 (Outbound Template Messaging) tamamlandı. Faz 2 (Callbacks, Inbound, Conversations) sırada.

### 11A — Twilio Şablon Yönetimi ✅ (Tamamlandı — Faz 17B ile birlikte)
- [x] **11A.1** — Şablon Veritabanı Şeması:
  - `WhatsappTemplate` tablosu: `id`, `companyId`, `name`, `category`, `variables`, `exampleValues`.
  - `WhatsappTemplateTranslation` tablosu: `id`, `templateId`, `languageId`, `content`, `twilioTemplateId`, `status`.
  - `WhatsappRule` tablosu: `id`, `companyId`, `templateId`, `triggerEvent`, `isActive`, `variableMapping`.
- [x] **11A.2** — Şablon Servisi (`WhatsappTemplateService`):
  - `createTemplate()`: Yeni şablon oluştur.
  - `addTranslation()`: Twilio Content API ile dil bazlı çeviri oluştur ve onaya gönder.
  - `translateBulk()`: AI ile birden fazla dile toplu çeviri (LLM + Twilio Content API).
  - `syncTemplateStatus()`: Twilio'dan şablon onay durumunu çek.
  - `processRuleAndSend()`: Event tetiklendiğinde kuralı bul, değişkenleri eşle, kuyruğa ekle.
  - `previewRule()`: Gönderilecek mesajın değişkenlerle doldurulmuş önizlemesini getir.
- [x] **11A.3** — Arka Plan Mesaj Kuyruğu (`WhatsappOutboundProcessor`):
  - BullMQ ile `whatsapp-outbound` kuyruğu.
  - Template SID ile gönderim, fallback olarak düz metin gönderim.
  - Gönderim sonrası `welcomeSent`/`whatsappSent` durum güncelleme.
  - 5 deneme, üstel geri çekilme (exponential backoff).
- [x] **11A.4** — Şablon Yönetim Arayüzü (Frontend - `WhatsappSettings.jsx`):
  - Şablon listeleme, oluşturma, silme.
  - Dil bazlı çeviri ekleme (tek tek ve toplu AI çeviri).
  - Otomasyon kuralları: Event-Template eşleme ve değişken mapping.
  - Twilio onay durumu senkronizasyonu (Status Sync).
  - Onay bekleyen şablonları sayfa yenilemede otomatik kontrol.
- [x] **11A.5** — Misafir Ekleme Önizleme (`CRMGuests.jsx`):
  - Yeni misafir ekleme penceresinde canlı mesaj önizleme.
  - Değişkenlerin (isim, oda no vb.) gerçek verilerle doldurulmuş halini gösterme.

### 11B — Mesaj Durum Takibi (Status Callbacks) — ✅ Tamamlandı
- [x] **11B.1** — Twilio Status Callback Webhook:
  - `POST /api/integrations/whatsapp/webhooks/status`: Mesaj durumu (sent, delivered, read, failed) callback'ini yakala.
  - Mesaj SID ile eşleştirip `WhatsappMessage` tablosundaki durumu güncelle.
- [x] **11B.2** — Mesaj Geçmişi Şeması:
  - `WhatsappMessage` tablosu: `id`, `companyId`, `guestId`, `conversationId`, `direction` (inbound/outbound), `status` (queued, sent, delivered, read, failed), `content`, `templateSid`, `twilioMessageSid`, `createdAt`.
- [x] **11B.3** — Gönderim servislerinde callback URL'yi mesaj oluşturma isteğine ekleme (`APP_URL` env üzerinden dinamik).

### 11C — Gelen Mesaj İşleme (Inbound) — ✅ Tamamlandı
- [x] **11C.1** — Inbound Webhook:
  - `POST /api/integrations/whatsapp/webhooks/inbound`: Misafirden gelen WhatsApp mesajlarını yakala.
  - Gelen telefon numarasına göre misafir eşleştirme.
  - Mesajı veritabanına kaydet, konuşmayı oluştur/güncelle.
- [x] **11C.2** — Otomatik GuestRequest Sistemi:
  - Anahtar kelime analizi (yardım, sorun, arıza, help vb.).
  - Eşleşen mesajlarda otomatik `GuestRequest` (source: whatsapp) oluşturma.
  - Gateway üzerinden admin'e anlık bildirim.
- [x] **11C.3** — WebSocket / Canlı Bildirim:
  - `WhatsappGateway` (`@nestjs/websockets`, `socket.io`) ile `/ws` namespace oluşturuldu.
  - Şirket bazlı room sistemi (multi-tenancy uyumlu).
  - Frontend `CRMConversations.jsx`'e `socket.io-client` entegre edildi.
  - Yeni inbound mesaj geldiğinde sayfa yenilemeden chat ve liste güncelleniyor.

### 11D — Çift Yönlü Sohbet (Conversations) — 🔮 Gelecek
- [ ] **11D.1** — Konuşma Geçmişi Şeması:
  - `WhatsappConversation` tablosu: `guestId`, `lastMessageAt`, `status` (active, closed).
  - `WhatsappMessage` tablosuna `conversationId` eklenmesi.
- [ ] **11D.2** — İletişim Merkezi Arayüzü (Frontend):
  - Sohbet Listesi: Aktif ve geçmiş sohbetler.
  - Chat Penceresi: WhatsApp Web benzeri arayüz.
  - Entegrasyon: Sohbet içinden "Talep Oluştur" butonu.

### 11E — 24 Saat Kuralı Yönetimi — 🔮 Gelecek
- [ ] **11E.1** — Session Takibi:
  - Misafirin son mesaj zamanını takip et.
  - 24 saat geçtiyse input alanını kilitle veya sadece "Şablon" seçimine izin ver.
- [ ] **11E.2** — Akıllı Gönderim:
  - `sendMessage` servisini güncelle:
    - Son mesaj < 24 saat ise -> Serbest metin gönder.
    - Son mesaj > 24 saat ise -> Hata dön veya Şablon Seçimine yönlendir.

### Kabul Kriteri (Tümü Tamamlandığında)
- [x] Twilio şablonları sistemden seçilip gönderilebiliyor.
- [x] Şablon değişkenleri otomatik eşlenip gönderiliyor.
- [x] Mesaj gönderilmeden önce önizleme yapılabiliyor.
- [x] Mesajlar BullMQ kuyruğu ile güvenilir şekilde gönderiliyor.
- [x] Tüm WhatsApp trafiği (giden/gelen) veritabanında saklanıyor ve Sohbet (Conversation) ile ilişkilendiriliyor.
- [x] Mesaj durumu (delivered, read, failed) callback ile takip ediliyor.
- [x] Operatör, misafir yanıt verdiğinde anlık (WebSocket) olarak görüyor ve yanıtlayabiliyor.
- [x] 24 saat kuralı kullanıcı dostu şekilde yönetiliyor.

---