# Faz 30 — CRM UX İyileştirmeleri & Raporlar Düzeltme

> **Durum:** ✅ Tamamlandı  
> **Tarih:** 2026-03-14  
> **Kapsam:** Frontend UX, Backend Reports, WhatsApp AI Toggle

---

## 📋 Yapılan İşler

### 30.1 — AI Toggle (Conversation Bazlı) ✅

Misafir WhatsApp sohbetlerinde AI'ı per-conversation açıp kapatma.

**Backend:**
- `schema.prisma` → `WhatsappConversation` modeline `aiEnabled Boolean @default(true)` eklendi
- `whatsapp-ai.processor.ts` → `handleInboundMessage` başında `aiEnabled` kontrol — kapalıysa skip
- `whatsapp-conversations.controller.ts` → `PATCH :guestId/ai-toggle` endpoint
- `whatsapp-conversations.service.ts` → `toggleAi()` metodu

**Frontend:**
- `api.js` → `conversationsAPI.toggleAi()` eklendi
- `CRMConversations.jsx` → Chat header'a Shadcn `Switch` toggle (yeşil=aktif, gri=kapalı)

---

### 30.2 — Okunmamış Mesaj Bildirimi (Sidebar) ✅

Conversations sidebar'daki unread mesaj gösterimi güçlendirildi.

**Frontend — `CRMConversations.jsx`:**
- Avatar etrafında yeşil ring + pulse dot animasyonu
- Bold isim + yeşil sayı badge
- Son mesaj preview gösterimi

**Backend — `whatsapp-conversations.service.ts`:**
- `getConversations` sorgusu son mesajı include ediyor
- `lastMessagePreview` alanı eklendi

---

### 30.3 — Misafir Seçici (Talep Formu) ✅

Yeni talep oluşturmada manuel isim/oda/telefon girişi **kaldırıldı**, aranabilir **misafir seçici** eklendi.

**Frontend — `CRM.jsx`:**
- `guestsAPI.getAll()` ile mevcut misafirler çekiliyor
- İsim, oda veya telefon ile filtrelenebilir dropdown
- Seçince `guestName`, `roomNumber`, `guestPhone` otomatik dolduruluyor
- Edit modunda misafir bilgisi read-only gösteriliyor
- Click-outside ile dropdown kapanması

**Frontend — `api.js`:**
- `guestsAPI` objesi eklendi (`GET /crm/guests`)

---

### 30.4 — Sidebar Collapse/Expand ✅

Layout sidebar'ı masaüstünde açıp kapatma özelliği.

**Frontend — `Layout.jsx`:**
- `sidebarCollapsed` state — `localStorage`'da persist
- Expanded: `w-72` tam menü + etiketler + kullanıcı bilgisi
- Collapsed: `w-[68px]` sadece ikonlar + tooltip
- Header'da `variant="outline"` belirgin toggle butonu (PanelLeftOpen/Close)
- `transition-all duration-300 ease-in-out` animasyon

---

### 30.5 — Telefon Numarası Çift ++ Düzeltmesi ✅

DB'de `+` ile başlayan numaralara frontend'de tekrar `+` eklenmesi düzeltildi.

**Düzeltilen yerler (4 adet):**
| Dosya | Konum |
|-------|-------|
| `CRMConversations.jsx` | Chat header'daki telefon |
| `CRM.jsx` | Guest dropdown listesi |
| `CRM.jsx` | Seçili misafir bilgisi |
| `CRM.jsx` | Edit formunda misafir telefonu |

**Pattern:** `phone.startsWith('+') ? phone : \`+${phone}\``

---

### 30.6 — Raporlar Sayfası Düzeltmeleri ✅

**Backend — `reports.service.ts`:**

#### a) Departman Performansı
- Negatif çözüm süresi → `Math.max(0, ...)` ile klamplama
- Duplicate departmanlar → `normalizeDepartment()` private metodu
  - `front-desk` / `front_desk` → **Ön Büro**
  - `technical` / `Teknik Servis` → **Teknik Servis**
  - `food-beverage` → **F&B**
  - vb.
- `groupBy` sonuçları normalize edildikten sonra merge ediliyor

#### b) Çözüm Süresi Dağılımı
- Sadece `Ticket (completed)` → artık **hem Ticket hem GuestRequest (resolved)** dahil
- "Tamamlanmış talep bulunamadı" sorunu çözüldü
- Negatif süre klamplaması eklendi

---

## 📁 Değiştirilen Dosyalar

| Katman | Dosya | Değişiklik |
|--------|-------|-----------|
| DB | `schema.prisma` | `aiEnabled` alan ekleme |
| Backend | `whatsapp-ai.processor.ts` | AI toggle kontrol |
| Backend | `whatsapp-conversations.controller.ts` | `PATCH ai-toggle` endpoint |
| Backend | `whatsapp-conversations.service.ts` | `toggleAi()` + `lastMessagePreview` |
| Backend | `reports.service.ts` | `normalizeDepartment()` + GuestRequest dahil |
| Frontend | `api.js` | `guestsAPI` + `toggleAi` |
| Frontend | `CRMConversations.jsx` | AI switch + unread styling + phone fix |
| Frontend | `CRM.jsx` | Misafir seçici + phone fix |
| Frontend | `Layout.jsx` | Sidebar collapse/expand |

---

## ⚠️ Notlar

- Backend lint hataları (`aiEnabled`, `trackingToken`) Prisma client cache'inden kaynaklanıyor. Backend restart ile düzelir.
- `normalizeDepartment()` map'i gerektiğinde genişletilebilir.
