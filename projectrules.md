
Agent Kuralları (Project Rules)
1. Migration Planına Tam Sadakat

Her büyük işlem öncesinde ve sonrasında 
MIGRATION_PLAN.md
 dosyasını kontrol et ve güncelle.
Yapılan işleri, tamamlanan fazları ve bir sonraki adımın ne olduğunu her zaman bu dosyadan takip et.
Sistemsel iyileştirme önerilerini önce bu dosyaya "Future Work" veya analiz olarak ekle, kullanıcı onayından sonra geliştir.
2. Backend "Verification First" Yaklaşımı

Backend'de bir servis, controller veya logic değişikliği yapıldıktan sonra mutlaka backend/test/ altında ilgili E2E testini yaz veya mevcut olanı çalıştırarak doğrula.
Testler geçmeden "tamamlandı" bilgisi verme.
Prisma şema değişikliklerinden sonra npx prisma generate ve npx prisma migrate dev komutlarını planlı bir şekilde çalıştır.
3. Uçtan Uca (End-to-End) Veri Uyumluluğu

Backend'de dönen her veri objesi DataMapper.mapToFrontend (veya ilgili mapper) filtresinden geçerek frontend'e camelCase formatında gönderilmelidir.
Backend'de yapılan bir alan (field) değişikliğinin frontend'deki tüm karşılıklarını (listing, form, detail, interface) kontrol et ve güncelle.
snake_case kesinlikle frontend tarafına sızmamalıdır.
4. DTO ve Swagger Dökümantasyonu

Oluşturulan her yeni endpoint için DTO (Data Transfer Object) tanımla.
Swagger üzerinden @ApiProperty() ve @ApiOperation() dökümantasyonunu eksiksiz yap ki API manuel olarak da test edilebilsin.
5. Frontend Bileşen Standartları

Ad-hoc (rastgele) CSS yazmak yerine mevcut frontend/src/components/ui/ altındaki Shadcn bileşenlerini kullan.
Tasarımlarda design_guidelines.json dosyasına ve modern "Glassmorphism" estetiğine sadık kal.
Mobil uyumluluğu (Responsive Design) her zaman önceliklendir.
6. Hata Yönetimi & Güvenlik

Backend hataları her zaman kullanıcı dostu bir detail mesajı dönmelidir.
Rol bazlı yetkilendirmeyi (@Roles) her zaman endpoint bazında kontrol et.

7. Kuralların Güncellenmesi

Projede kuralların yetersiz kaldığı, güncellenmesi gerektiği veya daha iyi bir yöntem önerildiği durumlarda bu dosya (projectrules.md) güncellenmelidir.
Agent, kural değişikliği önerdiğinde kullanıcı onayını alıp bu dosyayı revize etmelidir.
