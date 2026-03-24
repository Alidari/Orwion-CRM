# Faz 43: CRM Talepler — Kanban Board Görünümü

> **Durum:** ⏳ Planlandı  
> **Öncelik:** Yüksek  
> **Bağımlılık:** Faz 42 (Talepler tablo altyapısı tamamlandı)

---

## 🎯 Amaç

Talepler ekranında kullanıcının **Liste (Table)** ve **Kanban Board** görünümleri arasında geçiş yapabilmesini sağlamak. Kanban Board'da sütunlar duruma göre (Beklemede, İşlemde, Çözüldü, İptal) ayrılacak ve kart sürükle-bırak ile durum değişikliği yapılabilecek.

---

## 📋 Gereksinimler

### Görünüm Değiştirici
- Talepler tabının üstüne **Liste / Kanban** görünüm değiştirici eklenmeli
- Seçim localStorage'da saklanmalı (kullanıcı tercihi kalıcı)
- Shadcn ToggleGroup veya SegmentedControl tarzı UI

### Kanban Board
- **4 sütun**: Beklemede (pending), İşlemde (in_progress), Çözüldü (resolved), İptal (cancelled)
- Her sütun başlığında durum rengi + sayı badge
- Kartlarda: Misafir adı, oda no, talep özeti (truncated), öncelik badge, departman ikonu, görevli avatarı
- Kartlar sütunlar arası sürüklenebilir (drag & drop)
- Sürükleme sonrası backend'de status güncellenmeli

### Filtreleme & Arama
- Mevcut filtreler (departman, öncelik, arama) her iki görünümde de çalışmalı
- Filtre state'i paylaşımlı olmalı

### Backend
- Kanban görünümü için yeni endpoint **gerekli değil** — mevcut `findAll` pagination'sız çağrılabilir veya limit yüksek tutulabilir
- Alternatif: Gruplı endpoint `GET /crm/requests/grouped?groupBy=status` (opsiyonel optimizasyon)

---

## 🛠️ Teknik Plan

### Adım 1: Görünüm Toggle Bileşeni
- `viewMode` state: `'list'` | `'kanban'`
- Tabs veya ToggleGroup ile geçiş
- `localStorage.setItem('crm-view-mode', viewMode)` ile kalıcı kayıt

### Adım 2: Kanban Board Bileşeni
- Yeni bileşen: `frontend/src/components/crm/CRMKanbanBoard.jsx`
- Sürükle-bırak kütüphanesi: `@hello-pangea/dnd` (react-beautiful-dnd fork, aktif bakımlı)
- Veya native HTML5 Drag & Drop API (harici bağımlılık yok)

### Adım 3: Kanban Kart Bileşeni
- Yeni bileşen: `frontend/src/components/crm/KanbanCard.jsx`
- Compact kart: Misafir avatar, ad, oda, mesaj özeti, departman/öncelik badge

### Adım 4: Veri Akışı
- Kanban modunda `limit=200` ile tüm veriyi çek (veya pagination kaldır)
- Client tarafında `requests.filter(r => r.status === status)` ile gruplama
- Sürükleme sonrası `handleStatusChange(requestId, newStatus)` mevcut fonksiyon çağrılır

### Adım 5: Responsive Tasarım
- Desktop: 4 sütun yan yana
- Tablet: 2 sütun (scroll)
- Mobil: 1 sütun (status tabları veya accordion)

---

## 🎨 UI Referans

```
┌──────────────────────────────────────────────────────────────┐
│  [Liste ▫ Kanban]   🔍 Ara...   [Durum ▾] [Dept ▾] [Önc ▾] │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ○ Beklemede (5)   ● İşlemde (3)   ✓ Çözüldü (12)   ✕ İpt │
│  ┌────────────┐    ┌────────────┐  ┌────────────┐          │
│  │ M.Yılmaz   │    │ A.Kaya     │  │ J.Smith    │          │
│  │ Oda 305    │    │ Oda 112    │  │ Oda 501    │          │
│  │ Havlu iste │    │ Klima boz  │  │ Oda serv.. │          │
│  │ 🔴 Acil    │    │ 🟡 Orta    │  │ 🟢 Düşük   │          │
│  └────────────┘    └────────────┘  └────────────┘          │
│  ┌────────────┐    ┌────────────┐                           │
│  │ S.Öztürk   │    │ H.Müller   │                           │
│  │ Oda 208    │    │ Oda 419    │                           │
│  │ WiFi soru  │    │ Restoran.. │                           │
│  │ 🟡 Orta    │    │ 🟠 Yüksek  │                           │
│  └────────────┘    └────────────┘                           │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 📦 Bağımlılıklar

| Paket | Amaç | Alternatif |
|-------|------|-----------|
| `@hello-pangea/dnd` | Sürükle-bırak | Native HTML5 DnD API |

---

## ✅ Kabul Kriterleri

- [ ] Liste ↔ Kanban görünüm geçişi çalışıyor
- [ ] Tercih localStorage'da kalıcı
- [ ] Kanban'da 4 durum sütunu doğru gösteriliyor
- [ ] Kart sürükle-bırak ile durum değişikliği yapılabiliyor
- [ ] Backend'de status güncellemesi başarılı
- [ ] Mevcut filtreler (departman, öncelik, arama) her iki modda çalışıyor
- [ ] Mobil responsive tasarım
- [ ] Toast bildirimi (durum değiştiğinde)
