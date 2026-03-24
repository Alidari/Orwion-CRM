import * as bcrypt from 'bcrypt';

export const DEMO_ADMIN_PASSWORD_PLAIN = 'Demo2024!';

export async function hashPassword(plain: string): Promise<string> {
    return bcrypt.hash(plain, 10);
}

export const DEMO_ASSETS = [
    { name: 'Merkezi Klima Sistemi', serialNumber: 'AC-2019-001', category: 'Isıtma/Soğutma', warrantyMonths: 36, status: 'active', description: 'Tüm kat klima santralı', installationDate: new Date('2019-06-15') },
    { name: 'Ana Asansör', serialNumber: 'ELV-2020-001', category: 'Ulaşım', warrantyMonths: 60, status: 'active', description: '8 katlı ana bina asansörü', installationDate: new Date('2020-03-10') },
    { name: 'Jeneratör (250 kVA)', serialNumber: 'GEN-2018-001', category: 'Enerji', warrantyMonths: 48, status: 'maintenance', description: 'Yedek güç jeneratörü', installationDate: new Date('2018-09-01') },
    { name: 'Güvenlik Kamera Sistemi', serialNumber: 'CAM-2021-001', category: 'Güvenlik', warrantyMonths: 24, status: 'active', description: '32 kameralı IP kamera sistemi', installationDate: new Date('2021-11-20') },
    { name: 'Havuz Isıtma Sistemi', serialNumber: 'POOL-2020-001', category: 'Isıtma/Soğutma', warrantyMonths: 36, status: 'active', description: 'Açık havuz ısıtma pompası', installationDate: new Date('2020-05-01') },
    { name: 'Merkezi Ses Sistemi', serialNumber: 'AUD-2022-001', category: 'Ses/Görüntü', warrantyMonths: 24, status: 'active', description: 'Lobi ve restoran ambiyans sistemi', installationDate: new Date('2022-01-15') },
];

export const DEMO_INVENTORY = [
    { deviceType: 'pc', deviceName: 'Front Desk PC #1', brand: 'Dell', model: 'OptiPlex 7090', serialNumber: 'DELL-FD-001', location: 'Resepsiyon', status: 'active', ipAddress: '192.168.1.10', macAddress: 'AA:BB:CC:01:02:03' },
    { deviceType: 'pc', deviceName: 'Muhasebe PC', brand: 'HP', model: 'EliteDesk 800', serialNumber: 'HP-MUH-001', location: 'Muhasebe Odası', status: 'active', ipAddress: '192.168.1.11' },
    { deviceType: 'printer', deviceName: 'Resepsiyon Yazıcı', brand: 'Epson', model: 'WorkForce Pro WF-4820', serialNumber: 'EPS-001', location: 'Resepsiyon', status: 'active' },
    { deviceType: 'switch', deviceName: 'Ana Network Switch', brand: 'Cisco', model: 'SG350-28', serialNumber: 'CISCO-SW-001', location: 'Sunucu Odası', status: 'active' },
    { deviceType: 'tv', deviceName: 'Lobi TV', brand: 'Samsung', model: '75" Business TV', serialNumber: 'SAM-TV-001', location: 'Ana Lobi', status: 'active' },
    { deviceType: 'pc', deviceName: 'Bar Kasa Sistemi', brand: 'Acer', model: 'Veriton N4690', serialNumber: 'ACR-BAR-001', location: 'Ana Bar', status: 'active' },
    { deviceType: 'other', deviceName: 'UPS Güç Kaynağı', brand: 'APC', model: 'Smart-UPS 1500VA', serialNumber: 'APC-UPS-001', location: 'Sunucu Odası', status: 'active' },
    { deviceType: 'other', deviceName: 'WiFi Access Point (Kat 1)', brand: 'Ubiquiti', model: 'UniFi AP AC Pro', serialNumber: 'UBQ-AP-101', location: '1. Kat Koridor', status: 'active' },
];

export const DEMO_GUESTS = [
    { name: 'Ahmet Yılmaz', phone: '+90 532 111 2233', email: 'ahmet.yilmaz@example.com', language: 'tr', reservation: { roomNumber: '101', checkInDate: daysAgo(2), checkOutDate: daysLater(3), notes: 'VIP misafir, erken check-in talep etti', welcomeSent: true } },
    { name: 'Marie Dupont', phone: '+33 6 12 34 56 78', email: 'marie.dupont@example.fr', language: 'fr', reservation: { roomNumber: '205', checkInDate: daysAgo(1), checkOutDate: daysLater(4), notes: 'Fransızca konuşuyor, tercümana ihtiyaç duyabilir', welcomeSent: true } },
    { name: 'Mehmet & Ayşe Kaya', phone: '+90 542 333 4455', email: 'mkaya@example.com', language: 'tr', reservation: { roomNumber: '312', checkInDate: daysAgo(3), checkOutDate: daysLater(2), notes: 'Balayı çifti — sürpriz dekorasyon hazırlandı 🌹', welcomeSent: true } },
    { name: 'Thomas Müller', phone: '+49 171 234 5678', email: 't.muller@example.de', language: 'de', reservation: { roomNumber: '418', checkInDate: today(), checkOutDate: daysLater(6), notes: 'Bisiklet kiralama istedi', welcomeSent: false } },
    { name: 'Fatma Çelik', phone: '+90 555 777 8899', email: 'fatma.celik@example.com', language: 'tr', reservation: { roomNumber: '210', checkInDate: daysAgo(1), checkOutDate: daysLater(5), notes: 'Vejetaryen — restoran bilgilendirildi', welcomeSent: true } },
    { name: 'James & Sarah Wilson', phone: '+44 7700 900123', email: 'james.wilson@example.co.uk', language: 'en', reservation: { roomNumber: '501', checkInDate: today(), checkOutDate: daysLater(7), notes: 'İngiliz çift, şarap paketi aldılar', welcomeSent: true } },
    { name: 'Zeynep Arslan', phone: '+90 533 222 3344', email: 'zeynep.arslan@example.com', language: 'tr', reservation: { roomNumber: '108', checkInDate: daysAgo(4), checkOutDate: daysLater(1), notes: 'Iş seyahati — fatura şirkete kesilecek', welcomeSent: true } },
    { name: 'Carlos García', phone: '+34 612 345 678', email: 'c.garcia@example.es', language: 'es', reservation: { roomNumber: '303', checkInDate: daysAgo(2), checkOutDate: daysLater(5), notes: 'İspanya\'dan gelen grup lideri', welcomeSent: true } },
    { name: 'Yuki Tanaka', phone: '+81 90 1234 5678', email: 'y.tanaka@example.jp', language: 'ja', reservation: { roomNumber: '215', checkInDate: today(), checkOutDate: daysLater(3), notes: 'Japonca menü talep etti', welcomeSent: false } },
    { name: 'İbrahim Demir', phone: '+90 544 666 7788', email: 'ibrahim.demir@example.com', language: 'tr', reservation: { roomNumber: '407', checkInDate: daysAgo(1), checkOutDate: daysLater(2), notes: 'Doktor, iş toplantısı için geliyor', welcomeSent: true } },
    { name: 'Layla Al-Hassan', phone: '+971 50 123 4567', email: 'layla.hassan@example.ae', language: 'ar', reservation: { roomNumber: '119', checkInDate: today(), checkOutDate: daysLater(10), notes: 'Uzun konaklama — haftalık temizlik', welcomeSent: true } },
    { name: 'Petra Novak', phone: '+420 602 123 456', email: 'p.novak@example.cz', language: 'en', reservation: { roomNumber: '222', checkInDate: daysAgo(2), checkOutDate: daysLater(4), notes: 'Çek Cumhuriyeti\'nden, gezgin turist', welcomeSent: true } },
];

export const DEMO_RESERVATIONS = [
    { guestName: 'Ahmet Yılmaz', roomNumber: '101', phone: '+90 532 111 2233', restaurant: 'main', date: todayStr(), time: '20:00', guestsCount: 2, notes: 'Köşe masa tercih ediyor, mum ışığı istedi', status: 'confirmed', whatsappSent: true },
    { guestName: 'Marie Dupont', roomNumber: '205', phone: '+33 6 12 34 56 78', restaurant: 'terrace', date: todayStr(), time: '19:30', guestsCount: 1, notes: 'Gluten-free menü istedi', status: 'confirmed', whatsappSent: false },
    { guestName: 'Thomas Müller', roomNumber: '418', phone: '+49 171 234 5678', restaurant: 'main', date: tomorrowStr(), time: '21:00', guestsCount: 3, notes: 'Almanya\'dan misafir bekliyor, şarap saklama', status: 'pending', whatsappSent: false },
    { guestName: 'James Wilson', roomNumber: '501', phone: '+44 7700 900123', restaurant: 'pool', date: todayStr(), time: '13:00', guestsCount: 2, notes: 'Havuzbaşı öğle yemeği', status: 'confirmed', whatsappSent: true },
    { guestName: 'Yuki Tanaka', roomNumber: '215', phone: '+81 90 1234 5678', restaurant: 'main', date: tomorrowStr(), time: '19:00', guestsCount: 1, notes: 'Vejetaryen seçenekler soruldu', status: 'pending', whatsappSent: false },
    { guestName: 'Carlos García', roomNumber: '303', phone: '+34 612 345 678', restaurant: 'terrace', date: tomorrowStr(), time: '20:30', guestsCount: 6, notes: 'Grup resmi yemeği — özel menü', status: 'confirmed', whatsappSent: true },
    { guestName: 'Zeynep Arslan', roomNumber: '108', phone: '+90 533 222 3344', restaurant: 'main', date: todayStr(), time: '12:30', guestsCount: 1, notes: 'Iş yemeği — fatura gerekli', status: 'confirmed', whatsappSent: true },
    { guestName: 'Fatma Çelik', roomNumber: '210', phone: '+90 555 777 8899', restaurant: 'pool', date: tomorrowStr(), time: '11:00', guestsCount: 2, notes: 'Havuzbaşı kahvaltı paketi', status: 'pending', whatsappSent: false },
];

export const DEMO_MENU_ITEMS = [
    { restaurantId: 'main', name: 'Türk Kahvaltısı Tabağı', description: 'Beyaz peynir, zeytin, bal, kaymak, simit, çeşit reçel ve ıhlamur çayı', price: 280, category: 'Kahvaltı' },
    { restaurantId: 'main', name: 'Izgara Levrek', description: 'Deniz levreği, ızgara sebzeler, limon sosu ve pilav', price: 580, category: 'Ana Yemek' },
    { restaurantId: 'main', name: 'Kuzu Tandır', description: '12 saat fırında pişirilmiş kuzu but, nohutlu pilav, közlenmiş domates', price: 680, category: 'Ana Yemek' },
    { restaurantId: 'main', name: 'Sezar Salata', description: 'Romain marul, parmesan, kruton, Sezar sosu, opsiyonel tavuk göğsü', price: 220, category: 'Başlangıç' },
    { restaurantId: 'main', name: 'Fıstıklı Baklava', description: 'Ev yapımı Antep fıstıklı baklava, kaymak ile servis', price: 180, category: 'Tatlı' },
    { restaurantId: 'main', name: 'Türk Çayı & Fincan Kahve', description: 'Çay bardağı veya fincan kahve, şeker seçeneğiyle', price: 60, category: 'İçecek' },
    { restaurantId: 'terrace', name: 'Teras Serpme Kahvaltı', description: 'Açık büfe kahvaltı tabağı, taze sıkılmış portakal suyu', price: 350, category: 'Kahvaltı' },
    { restaurantId: 'pool', name: 'Havuzbaşı Burger & Patates', description: 'Angus burger, ev yapımı patates kızartması, soğuk içecek', price: 320, category: 'Ana Yemek' },
];

export const DEMO_REVIEWS = [
    { platform: 'google', guestName: 'Ahmet K.', rating: 5, title: 'Mükemmel konaklama!', content: 'Odalar çok temiz ve ferahti. Personel güleryüzlü ve yardımsever. Kahvaltı menüsü harikaydı. Kesinlikle tekrar geleceğim.', date: daysAgoStr(3), relativeTime: '3 gün önce', response: 'Değerli misafirimiz, memnuniyetiniz bizim önceliğimizdir. Tekrar görüşmek dileğiyle!' },
    { platform: 'tripadvisor', guestName: 'Marie D.', rating: 4, title: 'Very nice hotel, great location', content: 'The location is perfect, close to everything. Staff was helpful with English. Room was clean and comfortable. Breakfast could have more variety.', date: daysAgoStr(7), relativeTime: '1 hafta önce', response: null },
    { platform: 'google', guestName: 'T. Müller', rating: 5, title: 'Sehr empfehlenswert!', content: 'Ausgezeichnetes Hotel mit freundlichem Personal. Das Frühstück war sehr lecker und abwechslungsreich. Besonders das türkische Frühstück war ein Highlight.', date: daysAgoStr(10), relativeTime: '10 gün önce', response: 'Wir freuen uns über Ihre positive Bewertung!' },
    { platform: 'google', guestName: 'Zeynep A.', rating: 4, title: 'İş seyahati için ideal', content: 'İş seyahatlerimde tercih ettiğim bir otel oldu. Hızlı WiFi, sessiz odalar ve verimli resepsiyon hizmeti. Restoran fiyatları biraz yüksek ama kalite iyi.', date: daysAgoStr(5), relativeTime: '5 gün önce', response: 'Görüşleriniz için teşekkürler, WiFi altyapımızı güçlendirmeye devam ediyoruz.' },
    { platform: 'booking', guestName: 'Carlos G.', rating: 4, title: 'Grup seyahati harika geçti', content: 'Grup olarak geldik ve herkes memnun ayrıldı. Konferans salonu ihtiyaçlarımızı karşıladı. Teras restoranı akşam yemekleri için mükemmeldi.', date: daysAgoStr(2), relativeTime: '2 gün önce', response: null },
    { platform: 'tripadvisor', guestName: 'Layla H.', rating: 3, title: 'İyi ama geliştirilebilir', content: 'Oda konforlu fakat minibar fiyatları fahiş. Havuz küçük ve kalabalık oluyor. Personel gece geç saatlerde biraz ilgisiz kalıyor.', date: daysAgoStr(1), relativeTime: 'Dün', response: 'Geri bildiriminiz için teşekkürler, geliştirme süreçlerimizde değerlendireceğiz.' },
];

export const DEMO_GUEST_REQUESTS = [
    { guestName: 'Ahmet Yılmaz', roomNumber: '101', originalMessage: 'Odama ekstra yastık ve havlu getirilmesini istiyorum', department: 'housekeeping', priority: 'medium', status: 'completed', resolvedAt: minutesAgo(45) },
    { guestName: 'Marie Dupont', roomNumber: '205', originalMessage: 'I need a wake-up call at 7:00 AM tomorrow please', department: 'front-desk', priority: 'high', status: 'in_progress', resolvedAt: null },
    { guestName: 'Mehmet Kaya', roomNumber: '312', guestPhone: '+90 542 333 4455', originalMessage: 'Odasına çiçek ve şampanya servisi istiyor, balayı sürprizi', department: 'food-beverage', priority: 'high', status: 'completed', resolvedAt: hoursAgo(2) },
    { guestName: 'Thomas Müller', roomNumber: '418', originalMessage: 'The air conditioning is too loud and making strange noises', department: 'technical', priority: 'high', status: 'in_progress', resolvedAt: null },
    { guestName: 'Fatma Çelik', roomNumber: '210', originalMessage: 'Oda servisinden vejetaryen kahvaltı istiyorum, 08:30\'a kadar', department: 'food-beverage', priority: 'medium', status: 'pending', resolvedAt: null },
    { guestName: 'James Wilson', roomNumber: '501', originalMessage: 'Could you please arrange a taxi to the airport for tomorrow at 10 AM?', department: 'front-desk', priority: 'medium', status: 'pending', resolvedAt: null },
    { guestName: 'Yuki Tanaka', roomNumber: '215', originalMessage: 'WiFi parolası çalışmıyor, bağlanamıyorum', department: 'technical', priority: 'high', status: 'completed', resolvedAt: minutesAgo(20) },
    { guestName: 'İbrahim Demir', roomNumber: '407', originalMessage: 'Odalarda sigara içilemiyor mu? Balkon var mı?', department: 'front-desk', priority: 'low', status: 'completed', resolvedAt: hoursAgo(1) },
    { guestName: 'Layla Al-Hassan', roomNumber: '119', originalMessage: 'Mini bar yenilenmedi, fatura kesilebilir mi?', department: 'housekeeping', priority: 'medium', status: 'pending', resolvedAt: null },
    { guestName: 'Petra Novak', roomNumber: '222', originalMessage: 'SPA randevusu almak istiyorum, masaj 60 dakika', department: 'spa', priority: 'medium', status: 'in_progress', resolvedAt: null },
    { guestName: 'Carlos García', roomNumber: '303', originalMessage: 'The shower hot water took very long to heat up this morning', department: 'technical', priority: 'medium', status: 'completed', resolvedAt: hoursAgo(3) },
    { guestName: 'Zeynep Arslan', roomNumber: '108', originalMessage: 'Ekstra şarj adaptörü var mı? Tip C gerekiyor', department: 'front-desk', priority: 'low', status: 'completed', resolvedAt: minutesAgo(90) },
];

export const DEMO_TICKETS = [
    { title: '418 No\'lu Oda Klima Arızası', description: 'Müşteri klimanın aşırı gürültü yaptığını ve istenilen sıcaklığa ulaşamadığını bildirdi. Teknisyen kontrolü gerekli.', status: 'in_progress', priority: 'high', resolvedAt: null },
    { title: 'Ana Asansör Yavaşlık Şikayeti', description: 'Asansör son 2 gündür yavaş çalışıyor ve ara sıra takılıyor. Bakım firması çağrılması önerilir.', status: 'pending', priority: 'high', resolvedAt: null },
    { title: 'Lobi WiFi Kapsama Düşüklüğü', description: 'Lobinin kuzey köşesinde WiFi sinyali çok zayıf. Erişim noktası yeniden konumlandırılmalı veya ek AP kurulmalı.', status: 'completed', priority: 'medium', resolvedAt: daysAgo(1) },
    { title: '205 Oda Duş Sıcak Su Gecikmesi', description: 'Müşteri sabah duş sıcak suyunun 5 dakika gecikmeyle geldiğini bildirdi. Boru hattı kontrolü.', status: 'completed', priority: 'low', resolvedAt: hoursAgo(4) },
    { title: 'Havuz Filtre Bakımı', description: 'Haftalık havuz filtre bakımı zamanı geldi. Su berraklığı azalmaya başladı.', status: 'pending', priority: 'medium', resolvedAt: null },
    { title: 'Resepsiyon PC #2 Ekran Bozukluğu', description: 'Resepsiyondaki ikinci bilgisayarın ekranında titreme ve renk bozukluğu var. Ekran değişimi gerekebilir.', status: 'completed', priority: 'medium', resolvedAt: daysAgo(2) },
    { title: 'Bar Kasa Sistemi Güncelleme', description: 'POS sisteminin yazılım güncellemesi beklemede. Kasa manuel işlem yapmak zorunda kalıyor.', status: 'in_progress', priority: 'high', resolvedAt: null },
    { title: 'Teras Işıklandırma Arızası', description: 'Teras restoran aydınlatmasının 3 spotunun lambası yanmış. Akşam saatlerinde görünürlük düşük.', status: 'pending', priority: 'low', resolvedAt: null },
    { title: 'Güvenlik Kamera #8 Offline', description: '3. kat koridor kamerası 2 gündür görüntü vermiyor. Kablo bağlantısı kontrol edilmeli.', status: 'in_progress', priority: 'high', resolvedAt: null },
    { title: 'Jeneratör Periyodik Bakımı', description: '250 kVA jeneratörün 6 aylık periyodik bakımı zamanı geldi. Servis firması randevusu alınmalı.', status: 'pending', priority: 'medium', resolvedAt: null },
];

export const DEMO_SURVEY = {
    title: 'Konaklama Memnuniyeti Anketi',
    description: 'Değerli misafirimiz, konaklamanızla ilgili deneyimlerinizi bizimle paylaşmanızı rica ederiz.',
    isActive: true,
    questions: [
        { text: 'Odanızın temizliği ve konforu nasıldı?', type: 'rating', order: 1 },
        { text: 'Resepsiyon ve personel hizmetini nasıl değerlendirirsiniz?', type: 'rating', order: 2 },
        { text: 'Restoran yemekleri ve sunumu nasıldı?', type: 'rating', order: 3 },
        { text: 'Otel genel temizliği ve bakımı nasıldı?', type: 'rating', order: 4 },
        { text: 'Tekrar otelimizie gelir misiniz?', type: 'rating', order: 5 },
    ],
};

export const DEMO_BAR_STOCK = {
    barName: 'Ana Bar',
    barLocation: 'Lobi',
    items: JSON.stringify([
        { productName: 'Efes Pilsen 33cl', unit: 'şişe', yesterdayRemaining: 48, received: 0, todayCount: 42, consumption: 6, unitPriceTl: 85, totalCostTl: 510, totalCostEur: 14.37 },
        { productName: 'Tekirdağ Gold Rakı 70cl', unit: 'şişe', yesterdayRemaining: 8, received: 0, todayCount: 6, consumption: 2, unitPriceTl: 420, totalCostTl: 840, totalCostEur: 23.67 },
        { productName: "Jack Daniel's Whiskey 70cl", unit: 'şişe', yesterdayRemaining: 4, received: 0, todayCount: 3, consumption: 1, unitPriceTl: 680, totalCostTl: 680, totalCostEur: 19.15 },
        { productName: 'Sauvignon Blanc 75cl', unit: 'şişe', yesterdayRemaining: 12, received: 0, todayCount: 9, consumption: 3, unitPriceTl: 320, totalCostTl: 960, totalCostEur: 27.04 },
        { productName: 'Coca-Cola 33cl', unit: 'kutu', yesterdayRemaining: 96, received: 24, todayCount: 84, consumption: 36, unitPriceTl: 45, totalCostTl: 1620, totalCostEur: 45.63 },
        { productName: 'San Pellegrino 75cl', unit: 'şişe', yesterdayRemaining: 60, received: 0, todayCount: 54, consumption: 6, unitPriceTl: 65, totalCostTl: 390, totalCostEur: 10.99 },
        { productName: 'Red Bull 250ml', unit: 'kutu', yesterdayRemaining: 36, received: 0, todayCount: 30, consumption: 6, unitPriceTl: 95, totalCostTl: 570, totalCostEur: 16.06 },
        { productName: 'Absolut Vodka 70cl', unit: 'şişe', yesterdayRemaining: 5, received: 0, todayCount: 4, consumption: 1, unitPriceTl: 550, totalCostTl: 550, totalCostEur: 15.49 },
    ]),
};

export const DEMO_PROPOSALS = [
    {
        title: 'Yıllık Teknik Servis & Bakım Sözleşmesi',
        lineItems: JSON.stringify([
            { name: 'Asansör Bakımı (Yıllık)', quantity: 1, unitPrice: 12000, total: 12000 },
            { name: 'Klima Sistemi Bakımı (2 × yılda)', quantity: 2, unitPrice: 4500, total: 9000 },
            { name: 'Jeneratör Bakımı (Yıllık)', quantity: 1, unitPrice: 6500, total: 6500 },
            { name: 'Güvenlik Kamera Bakımı (Yıllık)', quantity: 1, unitPrice: 3000, total: 3000 },
        ]),
        discountPercent: 10,
        taxPercent: 20,
        notes: 'Sözleşme kapsamında acil arıza müdahaleleri 4 saat içinde gerçekleştirilecektir.',
        status: 'sent',
    },
    {
        title: 'SPA & Wellness Ekipman Yenileme',
        lineItems: JSON.stringify([
            { name: 'Masaj Masası (Elektrikli, 3 adet)', quantity: 3, unitPrice: 8500, total: 25500 },
            { name: 'Hidroterapi Küveti', quantity: 1, unitPrice: 45000, total: 45000 },
            { name: 'Sauna Kabini (4 kişilik)', quantity: 1, unitPrice: 28000, total: 28000 },
            { name: 'Kurulum & Montaj', quantity: 1, unitPrice: 5000, total: 5000 },
        ]),
        discountPercent: 5,
        taxPercent: 20,
        notes: 'Tüm ekipmanlar 2 yıl garanti kapsamındadır. Teknik eğitim dahildir.',
        status: 'draft',
    },
];

// ─── WhatsApp Demo Data ──────────────────────────────────────────────
// Each entry maps to a DEMO_GUESTS index (by roomNumber)
export const DEMO_WHATSAPP_MESSAGES: Array<{
    guestIndex: number;        // index into DEMO_GUESTS
    messages: Array<{ direction: 'inbound' | 'outbound'; content: string; minutesBefore: number }>;
}> = [
        {
            guestIndex: 0, // Ahmet Yılmaz / 101
            messages: [
                { direction: 'inbound', content: 'Merhaba, odama ekstra yastık gönderebilir misiniz?', minutesBefore: 120 },
                { direction: 'outbound', content: 'Merhaba Ahmet Bey, tabii ki! Ekstra yastıklarınız 10 dakika içinde odanıza iletilecektir.', minutesBefore: 118 },
                { direction: 'inbound', content: 'Teşekkür ederim, çok hızlısınız 👍', minutesBefore: 115 },
            ],
        },
        {
            guestIndex: 1, // Marie Dupont / 205
            messages: [
                { direction: 'inbound', content: 'Hello, I would like to request a gluten-free breakfast tomorrow morning please.', minutesBefore: 300 },
                { direction: 'outbound', content: 'Bonjour Marie! Of course, we have a gluten-free menu available. What time would you like breakfast delivered?', minutesBefore: 295 },
                { direction: 'inbound', content: 'Around 8:30 AM would be perfect, thank you!', minutesBefore: 290 },
                { direction: 'outbound', content: 'Perfect! We have noted your order for 08:30. Bon appétit! 🥐', minutesBefore: 285 },
            ],
        },
        {
            guestIndex: 2, // Mehmet & Ayşe Kaya / 312
            messages: [
                { direction: 'inbound', content: 'Merhaba! Odamıza gelmeden önce bir sürpriz hazırlayabilir misiniz? Balayımız 🌹', minutesBefore: 480 },
                { direction: 'outbound', content: 'Tebrikler! Odanızı çiçek ve mum ışığıyla süsleyeceğiz. Bir de şampanya ikramımız olacak. Ne zaman check-in yapıyorsunuz?', minutesBefore: 475 },
                { direction: 'inbound', content: 'Yaklaşık saat 15:00\'te geliyoruz.', minutesBefore: 472 },
                { direction: 'outbound', content: 'Çok güzel! Her şey sizi bekliyor olacak. Mutlu yıllar! 🥂', minutesBefore: 470 },
            ],
        },
        {
            guestIndex: 3, // Thomas Müller / 418
            messages: [
                { direction: 'inbound', content: 'Guten Tag! My air conditioning is very loud. Can someone check it?', minutesBefore: 60 },
                { direction: 'outbound', content: 'Hello Thomas! We apologize for the inconvenience. A technician will visit your room within 30 minutes.', minutesBefore: 55 },
                { direction: 'inbound', content: 'Thank you. I will be in the room.', minutesBefore: 53 },
            ],
        },
        {
            guestIndex: 4, // Fatma Çelik / 210
            messages: [
                { direction: 'inbound', content: 'Vejetaryen menünüzde neler var? Yarın için oda servisi sipariş etmek istiyorum.', minutesBefore: 200 },
                { direction: 'outbound', content: 'Merhaba Fatma Hanım! Vejetaryen seçeneklerimiz: Izgara sebze tabağı, mercimek çorbası, karışık salata ve quinoa salatası. Sipariş vermek ister misiniz?', minutesBefore: 195 },
                { direction: 'inbound', content: 'Sabah 08:30\'a kadar lütfen. Izgara sebze ve çorba olsun.', minutesBefore: 190 },
                { direction: 'outbound', content: 'Siparişiniz alındı! Yarın 08:30\'da odanızda hazır olacak. İyi geceler! 🌙', minutesBefore: 188 },
            ],
        },
        {
            guestIndex: 6, // Zeynep Arslan / 108
            messages: [
                { direction: 'inbound', content: 'Merhaba, Şirket faturası için bilgileri ne zaman istemeniz gerekiyor?', minutesBefore: 90 },
                { direction: 'outbound', content: 'Merhaba Zeynep Hanım! Check-out günü sabah resepsiyona bildirebilirsiniz. Vergi dairesine verilecek fatura için şirket bilgilerinizi yarın da iletebilirsiniz.', minutesBefore: 85 },
                { direction: 'inbound', content: 'Anladım, teşekkürler.', minutesBefore: 82 },
            ],
        },
    ];

// ─── Date helpers ────────────────────────────────────────────────────
export function daysAgo(n: number) { const d = new Date(); d.setDate(d.getDate() - n); return d; }
export function daysLater(n: number) { const d = new Date(); d.setDate(d.getDate() + n); return d; }
export function hoursAgo(h: number) { return new Date(Date.now() - h * 3600000); }
export function minutesAgo(m: number) { return new Date(Date.now() - m * 60000); }
export function today() { const d = new Date(); d.setHours(14, 0, 0, 0); return d; }
export function todayStr() { return new Date().toISOString().split('T')[0]; }
export function tomorrowStr() { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().split('T')[0]; }
export function daysAgoStr(n: number) { return daysAgo(n).toISOString().split('T')[0]; }
