# Faz 11K — WhatsApp Sohbet Ekranı İyileştirmeleri

> **Amaç:** Sohbet ekranında mesaj durumu (tik) gösterimi, anlık (real-time) inbound mesaj güncellemesi ve misafir/rezervasyon oluşturma akışında iyileştirmeler.
> **Başlangıç Tarihi:** 2026-03-11
> **Durum:** 🚧 Planlandı — az sonra uygulanacak

---

## 📋 Mevcut Sorunlar

| # | Sorun | Etki |
|---|-------|------|
| 1 | Mesaj durumları (gönderildi/iletildi/okundu tikleri) sohbet ekranında **görünmüyor** | Operatör mesajın ulaşıp ulaşmadığını bilemez |
| 2 | Gelen (inbound) mesajlar **anlık gelmiyor** — sayfayı yenileyince görünüyor | WebSocket bağlantısı çalışmıyor veya frontend dinlemiyor |
| 3 | Misafir/rezervasyon oluşturma ve **ilk mesaj gönderme akışında** iyileştirmeler gerekli | UX sorunları, eksik/yanlış veri akışı |

---

## 11K.1 — Mesaj Durum İkonları (Tik Gösterimi) ✉️

### Sorun Analizi
- Backend: `WhatsappMessage.status` alanı `queued / sent / delivered / read / failed` değerlerini tutuyor ✅
- Status callback webhook `POST /webhooks/status` → DB güncelleniyor ✅
- Frontend: **sohbet balonlarında status ikonu yok** ❌

### Yapılacaklar
- [ ] **11K.1.1** — `CRMConversations.jsx` içindeki mesaj balonlarına durum ikonu render et:
  ```
  queued   → ⏳ (gri saat)
  sent     → ✓  (tek gri tik)
  delivered → ✓✓ (çift gri tik)
  read     → ✓✓ (çift mavi tik — WhatsApp stili)
  failed   → ✕  (kırmızı X + hata tooltip)
  ```
- [ ] **11K.1.2** — Gönderilen (outbound) mesajların durumu gerçek zamanlı güncellenmeli:
  - Status callback geldiğinde backend `WhatsappGateway` üzerinden `status-update` eventi emit etmeli
  - Frontend bu eventi dinleyip ilgili mesaj balonunun ikonunu güncellemeli (sayfayı yenilemeden)

### Backend Değişikliği
- [ ] `whatsapp-webhook.controller.ts` → `handleStatusCallback()` içine, DB güncellemesinden sonra:
  ```typescript
  this.gateway.server.to(companyId).emit('message-status-update', {
    twilioMessageSid: MessageSid,
    status: mappedStatus,
  });
  ```
  - Bunun için companyId gerekli → `WhatsappMessage`'tan ilişkisel olarak çekilmeli

---

## 11K.2 — Anlık Inbound Mesaj (WebSocket Real-Time) ⚡

### Sorun Analizi
- Backend: `WhatsappGateway.emitNewInboundMessage()` zaten çağrılıyor ✅
- Frontend: `CRMConversations.jsx`'de socket.io bağlantısı var ama event'ler düzgün dinlenmiyor **❓**

### Yapılacaklar
- [ ] **11K.2.1** — `CRMConversations.jsx`'de WebSocket bağlantısını incele:
  - `socket.io-client` ile `/ws` namespace'e bağlanılıyor mu?
  - `join-company` eventi doğru `companyId` ile gönderiliyor mu?
  - `new-message` eventi dinleniyor mu?
- [ ] **11K.2.2** — Frontend'de `new-message` event handler'ı düzelt/ekle:
  - Gelen mesajı state'e ekle (sohbet listesini ve mesaj listesini güncelle)
  - Aktif konuşma değilse badge/bildirim göster
- [ ] **11K.2.3** — Konuşma listesindeki `lastMessage` da anlık güncellensin

---

## 11K.3 — Misafir/Rezervasyon Oluşturma & İlk Mesaj İyileştirmeleri 🏨

### Yapılacaklar

#### Misafir Oluşturma (GUEST_CREATED)
- [ ] **11K.3.1** — Misafir ekleme formunda telefon numarası formatı doğrulaması (ülke kodu zorunlu mu?)
- [ ] **11K.3.2** — `GUEST_CREATED` rule tetiklendiğinde, `RECEIVED` statüslü şablonların da kabul edilmesi ✅ (11K öncesi düzeltildi)
- [ ] **11K.3.3** — Gönderim başarılı/başarısız sonucunun frontend'e bildirilmesi (toast/bildirim)

#### Rezervasyon Oluşturma (RESERVATION_CREATED)
- [ ] **11K.3.4** — Rezervasyon formunda `variableMapping` doğru mevcut field adlarıyla eşlendiğinin kontrol edilmesi
- [ ] **11K.3.5** — Hatalı `companyId` Foreign Key constraint hatası — `createGuestRequest()` içinde `companyId` doğrulaması eklenmesi ✅ (AI processor bug fix)

#### İlk Mesaj Gönderme UX
- [ ] **11K.3.6** — Sohbet ekranında "İlk Mesajı Gönder" akışı iyileştirmesi:
  - Eğer 24 saat penceresi yoksa → otomatik şablon seçimi listesi aç
  - Şablon seçilince değişkenler otomatik misafir verisinden doldurulsun (preview ile)
- [ ] **11K.3.7** — Mesaj gönderim sonrası sohbet listesi otomatik güncellenmeli (polling veya WS)

---

## 📅 Uygulama Öncelik Sırası

| Öncelik | Konu | Tahmini Süre |
|---------|------|--------------|
| 🔴 **1** | Real-time inbound mesaj (WebSocket fix) | 1-2 saat |
| 🔴 **2** | Mesaj durum ikonları (frontend tik gösterimi) | 1-2 saat |
| 🟡 **3** | Status callback → WebSocket emit (backend) | 30 dk |
| 🟡 **4** | İlk mesaj gönderme UX iyileştirmesi | 1 saat |
| 🟢 **5** | Misafir/rezervasyon akışı iyileştirmeleri | 1 saat |

**Toplam Tahmini Süre:** ~1 gün

---

## Kabul Kriterleri

- [ ] Gönderilen mesaj → tik ikonu değişiyor: `⏳ → ✓ → ✓✓ → 🔵✓✓`
- [ ] Gerçek cihazdan WhatsApp mesajı atıldığında **sayfayı yenilemeden** sohbet ekranına düşüyor
- [ ] Sohbet listesindeki `Son Mesaj` anlık güncelleniyor
- [ ] Misafir eklendiğinde şablon mesaj gönderimi `RECEIVED` statüsüyle çalışıyor
- [ ] Hatalı `companyId` ile GuestRequest oluşturma hatası yok
