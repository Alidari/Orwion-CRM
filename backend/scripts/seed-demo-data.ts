// @ts-nocheck
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

async function main() {
    console.log('🚀 Starting Demo Data Seeding...');

    const passwordHash = await bcrypt.hash('password123', 10);

    try {
        console.log('🧹 Cleaning Database...');
        await prisma.$transaction([
            prisma.surveyResponse.deleteMany(),
            prisma.survey.deleteMany(),
            prisma.notification.deleteMany(),
            prisma.guest.deleteMany(),
            prisma.review.deleteMany(),
            prisma.reservation.deleteMany(),
            prisma.guestRequest.deleteMany(),
            prisma.serviceForm.deleteMany(),
            (prisma as any).menuItem.deleteMany(),
            prisma.barStock.deleteMany(),
            prisma.bar.deleteMany(),
            prisma.ticket.deleteMany(),
            prisma.inventoryItem.deleteMany(),
            prisma.asset.deleteMany(),
            prisma.user.deleteMany(),
            prisma.company.deleteMany(),
        ]);

        // 1. Companies
        console.log('🏢 Seeding Companies...');
        const orwion = await prisma.company.create({
            data: {
                id: 'orwion-id',
                name: 'Orwion Otel & Resort',
                address: 'Alanya, Antalya, Türkiye',
                phone: '+90 242 123 45 67',
                email: 'info@orwion.com',
                taxNumber: '1234567890',
                contactPerson: 'Ali Veli',
            }
        });

        const techPartner = await prisma.company.create({
            data: {
                id: 'tech-solutions-id',
                name: 'Tech Solutions A.Ş.',
                address: 'İstanbul, Türkiye',
                phone: '+90 212 987 65 43',
                email: 'support@techsolutions.com',
                taxNumber: '0987654321',
                contactPerson: 'Mehmet Yılmaz',
            }
        });

        // 2. Users
        console.log('👥 Seeding Users...');
        const superAdmin = await prisma.user.create({
            data: {
                id: 'super-admin-id',
                email: 'superadmin@orwion.com',
                password: passwordHash,
                name: 'Sistem Yöneticisi',
                role: 'super_admin',
                phone: '+90 555 000 00 00',
                companyId: orwion.id,
            }
        });

        const admin = await prisma.user.create({
            data: {
                id: 'admin-id',
                email: 'admin@orwion.com',
                password: passwordHash,
                name: 'Otel Admin',
                role: 'admin',
                phone: '+90 555 111 22 33',
                companyId: orwion.id,
            }
        });

        const technician1 = await prisma.user.create({
            data: {
                id: uuidv4(),
                email: 'tech1@techsolutions.com',
                password: passwordHash,
                name: 'Ahmet Teknik',
                role: 'technician',
                phone: '+90 555 222 33 44',
                companyId: techPartner.id,
            }
        });

        const technician2 = await prisma.user.create({
            data: {
                id: uuidv4(),
                email: 'tech2@techsolutions.com',
                password: passwordHash,
                name: 'Caner Usta',
                role: 'technician',
                phone: '+90 555 333 44 55',
                companyId: techPartner.id,
            }
        });

        // 3. Assets
        console.log('📦 Seeding Assets...');
        const asset1 = await prisma.asset.create({
            data: {
                id: uuidv4(),
                name: 'Cisco Core Switch',
                serialNumber: 'SN-CB-12345',
                category: 'network',
                companyId: orwion.id,
                installationDate: new Date('2023-01-15'),
                warrantyMonths: 36,
                description: 'Lobby ana dağıtım switch ünitesi',
                status: 'active',
            }
        });

        const asset2 = await prisma.asset.create({
            data: {
                id: uuidv4(),
                name: 'Endüstriyel Bulaşık Makinesi',
                serialNumber: 'SN-KITCH-9988',
                category: 'other',
                companyId: orwion.id,
                installationDate: new Date('2023-06-10'),
                warrantyMonths: 24,
                description: 'Ana mutfak bulaşık yıkama ünitesi',
                status: 'active',
            }
        });

        // 4. Tickets
        console.log('🎫 Seeding Tickets...');
        const ticket1 = await prisma.ticket.create({
            data: {
                id: uuidv4(),
                title: 'Mutfak Makinesi Arızası',
                description: 'Bulaşık makinesi su sızdırıyor ve sigorta attırıyor.',
                assetId: asset2.id,
                companyId: orwion.id,
                createdById: admin.id,
                assignedToId: technician1.id,
                status: 'in_progress',
                priority: 'high',
            }
        });

        const ticket2 = await prisma.ticket.create({
            data: {
                id: uuidv4(),
                title: 'Wi-Fi Bağlantı Sorunu',
                description: '3. kat odalarında internet hızı çok düşük.',
                assetId: asset1.id,
                companyId: orwion.id,
                createdById: admin.id,
                assignedToId: technician2.id,
                status: 'pending',
                priority: 'medium',
            }
        });

        // 5. Service Form for a completed task (New one)
        const ticket3 = await prisma.ticket.create({
            data: {
                id: uuidv4(),
                title: 'Klima Bakımı',
                description: '202 numaralı odanın kliması soğutmuyor.',
                companyId: orwion.id,
                createdById: admin.id,
                assignedToId: technician1.id,
                status: 'completed',
                priority: 'low',
            }
        });

        console.log('📝 Seeding Service Forms...');
        await prisma.serviceForm.create({
            data: {
                id: uuidv4(),
                ticketId: ticket3.id,
                companyId: orwion.id,
                technicianId: technician1.id,
                workDescription: 'Klima gazı basıldı ve filtreler temizlendi.',
                partsUsed: JSON.stringify([{ item: 'R410A Gaz', quantity: 1, unit: 'kg' }]),
                laborHours: 1.5,
                customerSignature: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
                status: 'signed',
                signedAt: new Date(),
            }
        });

        // 6. Guest Requests
        console.log('🛎️ Seeding Guest Requests...');
        await prisma.guestRequest.createMany({
            data: [
                {
                    id: uuidv4(),
                    guestName: 'Zeynep Kaya',
                    roomNumber: '105',
                    guestPhone: '+90 544 111 22 33',
                    originalMessage: 'Odaya ekstra havlu rica ediyoruz.',
                    department: 'housekeeping',
                    priority: 'low',
                    status: 'pending',
                    source: 'whatsapp',
                    companyId: orwion.id,
                },
                {
                    id: uuidv4(),
                    guestName: 'Murat Demir',
                    roomNumber: '302',
                    guestPhone: '+90 532 999 88 77',
                    originalMessage: 'Minibar soğutmuyor, teknik servis bakabilir mi?',
                    department: 'technical',
                    priority: 'medium',
                    status: 'in_progress',
                    assignedToId: technician2.id,
                    source: 'manual',
                    companyId: orwion.id,
                },
                {
                    id: uuidv4(),
                    guestName: 'Elena Ivanova',
                    roomNumber: '404',
                    guestPhone: '+7 900 123 45 67',
                    originalMessage: 'What time is dinner?',
                    translatedMessage: 'Akşam yemeği saat kaçta?',
                    detectedLanguage: 'en',
                    department: 'front_desk',
                    priority: 'low',
                    status: 'resolved',
                    resolutionNotes: 'Bilgi verildi: 19:00 - 21:00 arası.',
                    source: 'whatsapp',
                    resolvedAt: new Date(),
                    companyId: orwion.id,
                }
            ]
        });

        // 7. Guests
        console.log('👤 Seeding Guests...');
        await prisma.guest.createMany({
            data: [
                {
                    id: uuidv4(),
                    name: 'Zeynep Kaya',
                    roomNumber: '105',
                    phone: '+90 544 111 22 33',
                    email: 'zeynep@example.com',
                    checkInDate: new Date(),
                    checkOutDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
                    welcomeSent: true,
                    companyId: orwion.id,
                },
                {
                    id: uuidv4(),
                    name: 'Murat Demir',
                    roomNumber: '302',
                    phone: '+90 532 999 88 77',
                    checkInDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
                    checkOutDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
                    welcomeSent: true,
                    companyId: orwion.id,
                }
            ]
        });

        // 8. Bars & Stock
        console.log('🍺 Seeding Bar Data...');
        const lobbyBar = await prisma.bar.create({
            data: {
                id: 'lobby',
                name: 'Lobby Bar',
                location: 'Zemin Kat',
                companyId: orwion.id,
            }
        });

        const poolBar = await prisma.bar.create({
            data: {
                id: 'havuz',
                name: 'Pool Bar',
                location: 'Havuz Kenarı',
                companyId: orwion.id,
            }
        });

        await prisma.barStock.create({
            data: {
                id: uuidv4(),
                barId: lobbyBar.id,
                date: new Date().toISOString().split('T')[0],
                euroRate: 36.2,
                items: JSON.stringify([
                    { productName: 'Efes Pilsen 50cl', unit: 'Şişe', yesterdayRemaining: 0, received: 24, todayCount: 10, consumption: 14, unitPriceTl: 120, totalCostTl: 1680, totalCostEur: 46.41 },
                    { productName: 'Chivas Regal 12Y', unit: 'Şişe', yesterdayRemaining: 0, received: 2, todayCount: 1.5, consumption: 0.5, unitPriceTl: 2500, totalCostTl: 1250, totalCostEur: 34.53 }
                ]),
                updatedById: admin.id,
            }
        });

        // 9. Reservations
        console.log('🍽️ Seeding Reservations...');
        await prisma.reservation.createMany({
            data: [
                {
                    id: uuidv4(),
                    guestName: 'Zeynep Kaya',
                    roomNumber: '105',
                    restaurant: 'Italian Restaurant',
                    date: new Date().toISOString().split('T')[0],
                    time: '20:00',
                    guestsCount: 2,
                    status: 'pending',
                    companyId: orwion.id,
                }
            ]
        });

        // 10. Reviews
        console.log('⭐ Seeding Reviews...');
        await prisma.review.createMany({
            data: [
                {
                    id: uuidv4(),
                    platform: 'google',
                    guestName: 'Ayşe Y.',
                    rating: 5,
                    content: 'Harika bir tatil geçirdik, personel çok güleryüzlü.',
                    date: '2024-02-10',
                    response: 'Teşekkürler Ayşe Hanım, sizi tekrar bekleriz.',
                    companyId: orwion.id,
                },
                {
                    id: uuidv4(),
                    platform: 'manual',
                    guestName: 'Mehmet S.',
                    rating: 4,
                    content: 'Yemekler çok lezzetliydi ama havuz biraz kalabalıktı.',
                    date: '2024-02-14',
                    companyId: orwion.id,
                }
            ]
        });

        // 11. Menu Items
        console.log('🥗 Seeding Menu Items...');
        await prisma.menuItem.createMany({
            data: [
                {
                    id: uuidv4(),
                    restaurantId: 'italian',
                    name: 'Margherita Pizza',
                    description: 'Taze mozzarella, domates sosu ve fesleğen',
                    price: 350,
                    category: 'main',
                    companyId: orwion.id,
                },
                {
                    id: uuidv4(),
                    restaurantId: 'pruva',
                    name: 'Izgara Levrek',
                    description: 'Mevsim yeşillikleri ve limon sosu ile',
                    price: 650,
                    category: 'main',
                    companyId: orwion.id,
                }
            ]
        });

        // 12. Inventory
        console.log('💻 Seeding Inventory...');
        await prisma.inventoryItem.createMany({
            data: [
                {
                    id: uuidv4(),
                    companyId: orwion.id,
                    deviceType: 'printer',
                    deviceName: 'Resepsiyon HP Yazıcı',
                    brand: 'HP',
                    model: 'LaserJet Pro',
                    location: 'Resepsiyon',
                    quantity: 2,
                },
                {
                    id: uuidv4(),
                    companyId: orwion.id,
                    deviceType: 'laptop',
                    deviceName: 'Muhasebe Laptop',
                    brand: 'Dell',
                    model: 'Latitude',
                    location: 'Muhasebe Ofisi',
                    quantity: 1,
                }
            ]
        });

        // 13. Guests
        console.log('👤 Seeding Guests...');
        const guest = await prisma.guest.create({
            data: {
                id: uuidv4(),
                name: 'Mehmet Yilmaz',
                roomNumber: '101',
                companyId: orwion.id,
                checkInDate: new Date(),
                welcomeSent: true,
            }
        });

        // 14. Notifications
        console.log('🔔 Seeding Notifications...');
        await prisma.notification.create({
            data: {
                id: uuidv4(),
                userId: admin.id,
                title: 'Yeni Talep',
                message: 'Zeynep Kaya yeni bir talep oluşturdu.',
                type: 'info',
            }
        });

        console.log('\n✅ Demo Data Seeding completed successfully!');

    } catch (error) {
        console.error('\n❌ Seeding failed:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
