# Faz 11 — WhatsApp Webhook Test & AI Inbound İşleme

> **Amaç:** Twilio webhook'larının (status callback + inbound) gerçek trafikle test edilmesi; gelen mesajların AI (Gemini) ile kategorize edilerek akıllı otomatik aksiyonlar tetiklenmesi.
> **Başlangıç Tarihi:** 2026-03-11
> **Durum:** 🚧 Planlama Aşamasında

---

## 📋 Mevcut Durum Analizi

### ✅ Hazır Olan Bileşenler
| Bileşen | Dosya | Durum |
|---------|-------|--------|
| Status Callback Endpoint | `whatsapp-webhook.controller.ts` → `POST /api/integrations/whatsapp/webhooks/status` | ✅ Yazıldı |
| Inbound Webhook Endpoint | `whatsapp-webhook.controller.ts` → `POST /api/integrations/whatsapp/webhooks/inbound` | ✅ Yazıldı |
| Keyword-based GuestRequest | `AUTO_REQUEST_KEYWORDS` array | ✅ Yazıldı (kaba/basit) |
| WebSocket Gateway | `WhatsappGateway` | ✅ Çalışıyor |
| BullMQ Queue (Outbound) | `WhatsappOutboundProcessor` | ✅ Çalışıyor |
| Twilio Credentials | `.env` | ✅ Mevcut |
| `APP_URL` | `.env → http://localhost:8001` | ⚠️ Localhost → Twilio erişemez |

### ❌ Eksikler / Sorunlar

1. **`APP_URL` localhost** → Twilio webhook'ları dış sunucuya `POST` atar. `localhost:8001` ulaşılamaz → status callback ve inbound hiç çalışmıyor.
2. **Webhook güvenliği yok** → Twilio signature (`X-Twilio-Signature`) doğrulaması yapılmıyor; herhangi biri endpoint'e POST atabilir.
3. **AI işleme yok** → Gelen mesajlar sadece kaba keyword match ile GuestRequest'e dönüşüyor; kategori yanlış (`"Genel"` hardcoded), öncelik sabit (`medium`), Türkçe NLP yok.
4. **E2E test yok** → `test/` klasöründe WhatsApp webhook'ları için hiç E2E test dosyası yok.
5. **Bilinmeyen numara işleme** → Sistemde kayıtlı olmayan numaradan gelen mesaj sadece `logger.warn` yapılıp düşürülüyor.

---

## 11F — Webhook Erişilebilirliği (ngrok / Tunnel) 🌐

> Twilio webhookların local geliştirme ortamında test edilmesi için public URL gerekli.

### 11F.1 — ngrok Kurulumu & Yapılandırması
- [ ] Sisteme `ngrok` kurulması: `npm install -g ngrok` veya paket yöneticisiyle.
- [ ] Backend (port 8001) için tünel açılması: `ngrok http 8001`
- [ ] Twilio Console → WhatsApp Sandbox → "When a message comes in" webhook URL güncellenmesi: `https://XXXX.ngrok.io/api/integrations/whatsapp/webhooks/inbound`
- [ ] `.env` içinde `APP_URL` güncellenmesi: `APP_URL="https://XXXX.ngrok.io"`
- [ ] Status callback URL'si de zaten `APP_URL`'den türetiliyor → otomatik düzelir.

### 11F.2 — Ngrok Workflow Dosyası
- [ ] `.agents/workflows/start-ngrok.md` oluşturulması (kolayca hatırlanabilsin).

---

## 11G — Webhook Güvenliği (Twilio Signature Doğrulama) 🔒

> Twilio her webhook isteğine `X-Twilio-Signature` header'ı ekler. Bu imza doğrulanmadan endpoint herhangi biri tarafından tetiklenebilir.

### 11G.1 — Signature Guard Middleware
- [ ] `twilio` npm paketi zaten kurulu → `twilio.validateRequest()` kullanılacak.
- [ ] `TwilioSignatureGuard` NestJS Guard sınıfı yazılması (`src/integrations/whatsapp/guards/twilio-signature.guard.ts`).
- [ ] `WhatsappWebhookController`'a bu guard'ın eklenmesi.
- [ ] **⚠️ Dikkat:** `rawBody` middleware gerekli — Express'in body'yi parse etmeden önce ham buffer'ın saklanması.

---

## 11H — E2E Webhook Testleri 🧪

> `test/whatsapp-webhook.e2e-spec.ts` dosyası oluşturulacak.

### 11H.1 — Status Callback Testleri
- [ ] **Test 1:** Geçerli `MessageSid` ile `MessageStatus=delivered` → DB güncelleme doğrulama.
- [ ] **Test 2:** `MessageStatus=failed` + `ErrorMessage` → DB'de `failed` + hata mesajı.
- [ ] **Test 3:** `MessageStatus=undelivered` → `failed` olarak map edildiğini doğrula.
- [ ] **Test 4:** Bilinmeyen `MessageSid` → 200 döner ama DB değişmez (graceful handling).
- [ ] **Test 5:** Body boş / eksik alanlar → 200 döner, crash olmaz.

### 11H.2 — Inbound Mesaj Testleri
- [ ] **Test 6:** Kayıtlı misafirin numarasından gelen mesaj → `WhatsappMessage` oluştu, `WhatsappConversation` güncellendi.
- [ ] **Test 7:** Keyword içeren mesaj (`"yardım"`) → `GuestRequest` otomatik oluştu, `source: whatsapp`.
- [ ] **Test 8:** Keyword içermeyen normal mesaj → `GuestRequest` oluşmadı.
- [ ] **Test 9:** Bilinmeyen numara → 200 döner, DB'ye kayıt yapılmadı.
- [ ] **Test 10:** Twilio TwiML formatında `<Response></Response>` XML cevabı doğrulama.

### 11H.3 — Test Komutu
```bash
cd backend
npx jest --config test/jest-e2e.json test/whatsapp-webhook.e2e-spec.ts --verbose
```

---

## 11I — AI Destekli Gelen Mesaj İşleme (Gemini) 🤖

> Kaba keyword match → Gemini NLP ile kategorize, öncelik belirleme ve akıllı aksiyonlar.

### Mimari Akış

```
Twilio → POST /webhooks/inbound
    ↓
WhatsappWebhookController (mevcut)
    ↓
WhatsappMessage kaydedildi
    ↓
[YENİ] BullMQ → whatsapp-ai-processor Queue'ya job fırlatıldı
    ↓
WhatsappAiProcessor (arka planda çalışır):
    ├─ Gemini API çağrısı → analiz
    ├─ Kategori belirleme: Teknik / Housekeeping / F&B / Bilgi / Şikayet / Genel
    ├─ Öncelik: high / medium / low
    ├─ Intent: guestRequest / info / greeting / farewell / other
    └─ Aksiyon: 
         ├─ intent=guestRequest → GuestRequest.create()
         ├─ intent=greeting → otomatik karşılama cevabı gönder (WhatsApp)
         └─ diğer → sadece kaydet, operatöre bildir
```

### 11I.1 — AI Processor Queue Kurulumu
- [ ] `WhatsappAiProcessor` sınıfı oluşturulması (`src/integrations/whatsapp/whatsapp-ai.processor.ts`).
- [ ] BullMQ `whatsapp-ai` queue'sunun `whatsapp.module.ts`'e eklenmesi.
- [ ] `WhatsappWebhookController.handleInboundMessage()` içinde: mevcut keyword match kaldırılıp yerine `this.aiQueue.add('process-inbound', { messageId, content, guestId, companyId })` eklenmesi.

### 11I.2 — Gemini Analiz Prompt Tasarımı

```
Sen bir otel müşteri hizmetleri asistanısın. 
Misafirden gelen WhatsApp mesajını analiz et ve aşağıdaki JSON formatında cevap ver:

{
  "intent": "guestRequest | info | greeting | farewell | complaint | other",
  "category": "Teknik Servis | Housekeeping | F&B | Bilgi | Şikayet | Rezervasyon | Genel",
  "priority": "high | medium | low",
  "summary": "Talebin kısa Türkçe özeti (max 100 karakter)",
  "suggestedReply": "Misafire gönderilebilecek kısa ve kibarca Türkçe cevap taslağı",
  "shouldAutoReply": true | false
}

Misafir mesajı: "{{MESSAGE}}"
Misafir adı: {{GUEST_NAME}}, Oda: {{ROOM}}

Kurallar:
- "sorun, arıza, bozuk, çalışmıyor, kırık" → intent: guestRequest, priority: high
- "temizlik, havlu, çarşaf, yatak" → category: Housekeeping
- "yemek, menü, rezervasyon, masa" → category: F&B  
- "merhaba, günaydın, iyi akşamlar" → intent: greeting, shouldAutoReply: true
- "teşekkür, görüşürüz, bye" → intent: farewell, shouldAutoReply: true
- Öncelik çok yüksek olan talepler (acil, yangın, sağlık): priority: high + shouldAutoReply: false (hemen operatör devreye girmeli)
```

### 11I.3 — GuestRequest Otomatik Oluşturma (Geliştirilmiş)
- [ ] `intent === 'guestRequest'` → `GuestRequest.create()` çağrısı:
  - `department`: AI'dan gelen `category` değeri (artık hardcoded `Genel` değil)
  - `priority`: AI'dan gelen `priority`
  - `originalMessage`: ham mesaj
  - `summary`: AI özeti (yeni alan önerilir)
  - `source: 'whatsapp'`

### 11I.4 — Otomatik Karşılama Cevabı (Auto-Reply)
- [ ] `intent === 'greeting'` && `shouldAutoReply === true` → `WhatsappService.sendMessage()` ile hızlı Türkçe karşılama mesajı gönderilmesi.
- [ ] **Ayar:** Her şirket için oto-reply açık/kapalı yapılabilmeli (`Company` modeline `whatsappAutoReply Boolean @default(true)` alanı önerilir).
- [ ] 24 saat kuralı oto-reply için bypass edilir (şablon kullanılır).

### 11I.5 — Bilinmeyen Numara İşleme
- [ ] Şu an: sadece `logger.warn`, mesaj kaybolup gidiyor.
- [ ] Yeni davranış: `UnknownInboundMessage` tablosu oluşturulması **veya** SuperAdmin'e bildirim gönderilmesi.
- [ ] Alternatif: `phone` numarasını SuperAdmin paneline "Eşleştirilmemiş Mesajlar" listesi olarak göster.

---

## 11J — Webhook Test Senaryoları (Manuel - Curl) 🔧

> ngrok tüneli açık iken terminalde test edilecek hazır curl komutları.

### Status Callback Test
```bash
# Test: delivered status
curl -X POST http://localhost:8001/api/integrations/whatsapp/webhooks/status \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "MessageSid=SMtest123&MessageStatus=delivered"

# Test: failed status with error
curl -X POST http://localhost:8001/api/integrations/whatsapp/webhooks/status \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "MessageSid=SMtest123&MessageStatus=failed&ErrorMessage=30008"
```

### Inbound Message Test
```bash
# Test: keyword içeren mesaj
curl -X POST http://localhost:8001/api/integrations/whatsapp/webhooks/inbound \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=whatsapp:+905551234567&Body=Klima bozuk, yardım lazım&MessageSid=INtest456"

# Test: selam mesajı
curl -X POST http://localhost:8001/api/integrations/whatsapp/webhooks/inbound \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=whatsapp:+905551234567&Body=Merhaba, iyi akşamlar&MessageSid=INtest789"
```

---

## 📅 Uygulama Sırası

| Adım | Konu | Süre |
|------|------|------|
| **1** | ngrok kurulumu + Twilio Console webhook URL güncelle | 30 dk |
| **2** | Curl ile mevcut endpointleri test et (11J) | 1 saat |
| **3** | E2E test dosyası yaz (11H) | 2-3 saat |
| **4** | Twilio Signature Guard ekle (11G) | 1 saat |
| **5** | AI Processor Queue kur (11I.1) | 1 saat |
| **6** | Gemini prompt + analiz servisi yaz (11I.2) | 2 saat |
| **7** | GuestRequest iyileştirmesi (11I.3) | 1 saat |
| **8** | Auto-Reply mekanizması (11I.4) | 1 saat |
| **9** | Bilinmeyen numara işleme (11I.5) | 1 saat |

**Toplam Tahmini Süre:** ~2 gün

---

## Kabul Kriterleri

- [ ] Status callback: Twilio'dan gelen gerçek `delivered/read/failed` durumları DB'ye yansıyor.
- [ ] Inbound: Gerçek telefondan WhatsApp mesajı atıldığında DB'ye kaydediliyor ve WebSocket ile admin'e düşüyor.
- [ ] AI analiz: `"Klimam bozuk"` mesajı → category: Teknik Servis, priority: high, GuestRequest otomatik oluşuyor.
- [ ] AI analiz: `"Merhaba"` → greeting intent, auto-reply gidiyor.
- [ ] Webhook güvenliği: Sahte POST isteği `401` alıyor.
- [ ] Tüm E2E testler yeşil.
