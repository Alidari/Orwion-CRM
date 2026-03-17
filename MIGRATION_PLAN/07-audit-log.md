# Faz 19 — Audit Log (İşlem Geçmişi) (Tamamlandı ✅)

---

## Faz 19 — Audit Log (İşlem Geçmişi) Modülü

> **Amaç:** Sistemde yapılan tüm veri değişikliklerini (CREATE, UPDATE, DELETE) kimin, ne zaman ve nasıl yaptığını global olarak takip edebilmek. Güvenlik ve geriye dönük izlenebilirlik (Traceability) sağlamak.
> **Tahmini Süre:** ~1.5 - 2 gün

### Nasıl Yapılacak? (Mimari Yaklaşım)
1. **Veritabanı Modeli (`schema.prisma`):** `action`, `entity`, `entityId`, `oldData`, `newData`, `userId`, `companyId` alanlarını tutacak jenerik bir `AuditLog` modeli eklenecek.
2. **Context Yönetimi (`nestjs-cls`):** İsteği yapan kullanıcının (`userId`, `companyId`) bilgisini request yaşam döngüsü boyunca Request nesnesi yerine global ve asenkron (Async Local Storage) olarak taşıyabilmek için `nestjs-cls` paketi kurgulanacak.
3. **Prisma Client Extension (Global Hook):** DB katmanına giden tüm CRUD istekleri Prisma Extension özelliği ile (örn: `prisma.$extends`) izlenecek. Modelde bir güncelleme olduğunda, eski veri bulunacak, işlem tamamlanacak ve arkasından asenkron olarak `AuditLog` tablosuna log yazılacak. Bu sayede servis katmanlarındaki eski kodlara hiç dokunmadan global izleme sağlanacak.
4. **Frontend:** Admin paneline "İşlem Geçmişi" sayfası eklenecek.

### 19A — Veritabanı ve Şema Güncellemesi ✅ Tamamlandı
- [x] **19A.1** — `schema.prisma` dosyasına `AuditLog` modelinin eklenmesi.

### 19B — Kullanıcı Context Yönetimi (nestjs-cls) ✅ Tamamlandı
- [x] **19B.1** — `nestjs-cls` (Async Local Storage) kütüphanesinin kurulması.
- [x] **19B.2** — `TenantInterceptor` içinde `userId` ve `companyId` bilgilerinin CLS context'ine aktarılması.

### 19C — Prisma Middleware (Global Hook) ✅ Tamamlandı
- [x] **19C.1** — `prisma.service.ts` dosyasında Prisma Extensions kullanılarak CRUD operasyonlarının arasına girilmesi.
- [x] **19C.2** — Modellerde yapılan işlemlerin otomatik algılanıp asenkron loglanması.

### 19D — Frontend İşlem Geçmişi Arayüzü ✅ Tamamlandı
- [x] **19D.1** — Admin paneline "İşlem Geçmişi" (Audit Logs) adında yeni bir sayfa eklenmesi (Tarih, Model, Kullanıcı, İşlem filtrelenebilir).

---