"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongodb_1 = require("mongodb");
const client_1 = require("@prisma/client");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const MONGO_URL = 'mongodb://localhost:27017';
const DB_NAME = 'orwion_crm';
const prisma = new client_1.PrismaClient();
async function main() {
    const mongoClient = new mongodb_1.MongoClient(MONGO_URL);
    await mongoClient.connect();
    const db = mongoClient.db(DB_NAME);
    const orwion = await prisma.company.findFirst({ where: { name: { contains: 'Orwion' } } });
    const defaultCompanyId = orwion?.id || (await prisma.company.findFirst())?.id;
    if (!defaultCompanyId) {
        console.error('❌ No company found in PostgreSQL. Please seed companies first.');
        process.exit(1);
    }
    console.log('🚀 Starting Data Migration...');
    try {
        await migrateCompanies(db);
        await migrateUsers(db);
        await migrateAssets(db);
        await migrateTickets(db);
        await migrateServiceForms(db);
        await migrateProposals(db);
        await migrateGuestRequests(db, defaultCompanyId);
        await migrateGuests(db, defaultCompanyId);
        await migrateBarStock(db, defaultCompanyId);
        await migrateReservations(db, defaultCompanyId);
        await migrateReviews(db, defaultCompanyId);
        await migrateMenuItems(db, defaultCompanyId);
        await migrateInventory(db);
        await migrateNotifications(db);
        await extractFiles(db);
        console.log('\n✅ Migration completed successfully!');
    }
    catch (error) {
        console.error('\n❌ Migration failed:', error);
    }
    finally {
        await mongoClient.close();
        await prisma.$disconnect();
    }
}
async function migrateCompanies(db) {
    console.log('\n🏢 Migrating Companies...');
    const companies = await db.collection('companies').find({}).toArray();
    let count = 0;
    for (const doc of companies) {
        await prisma.company.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                name: doc.name,
                address: doc.address,
                phone: doc.phone,
                email: doc.email,
                taxNumber: doc.tax_number,
                contactPerson: doc.contact_person,
                createdAt: new Date(doc.created_at),
                updatedAt: new Date(doc.created_at)
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} companies.`);
}
async function migrateUsers(db) {
    console.log('\n👥 Migrating Users...');
    const users = await db.collection('users').find({}).toArray();
    let count = 0;
    for (const doc of users) {
        await prisma.user.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                email: doc.email,
                password: doc.password,
                name: doc.name,
                role: doc.role || 'customer',
                phone: doc.phone,
                companyId: doc.company_id,
                createdAt: new Date(doc.created_at),
                updatedAt: new Date(doc.created_at)
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} users.`);
}
async function migrateAssets(db) {
    console.log('\n📦 Migrating Assets...');
    const assets = await db.collection('assets').find({}).toArray();
    let count = 0;
    for (const doc of assets) {
        await prisma.asset.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                name: doc.name,
                serialNumber: doc.serial_number,
                category: doc.category,
                companyId: doc.company_id,
                installationDate: new Date(doc.installation_date),
                warrantyMonths: doc.warranty_months || 24,
                description: doc.description,
                barcode: doc.barcode,
                status: doc.status || 'active',
                createdAt: new Date(doc.created_at),
                updatedAt: new Date(doc.created_at)
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} assets.`);
}
async function migrateTickets(db) {
    console.log('\n🎫 Migrating Tickets...');
    const tickets = await db.collection('tickets').find({}).toArray();
    let count = 0;
    for (const doc of tickets) {
        await prisma.ticket.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                title: doc.title,
                description: doc.description,
                assetId: doc.asset_id,
                companyId: doc.company_id,
                createdById: doc.created_by,
                assignedToId: doc.assigned_to,
                status: doc.status || 'pending',
                priority: doc.priority || 'medium',
                attachments: JSON.stringify(doc.attachments || []),
                resolutionNotes: doc.resolution_notes,
                createdAt: new Date(doc.created_at),
                updatedAt: new Date(doc.updated_at || doc.created_at)
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} tickets.`);
}
async function migrateServiceForms(db) {
    console.log('\n📝 Migrating Service Forms...');
    const forms = await db.collection('service_forms').find({}).toArray();
    let count = 0;
    for (const doc of forms) {
        await prisma.serviceForm.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                ticketId: doc.ticket_id,
                companyId: doc.company_id,
                technicianId: doc.technician_id,
                workDescription: doc.work_description,
                partsUsed: JSON.stringify(doc.parts_used || []),
                laborHours: doc.labor_hours || 0,
                customerSignature: doc.customer_signature,
                technicianNotes: doc.technician_notes,
                status: doc.status || 'draft',
                createdAt: new Date(doc.created_at),
                signedAt: doc.signed_at ? new Date(doc.signed_at) : null
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} service forms.`);
}
async function migrateProposals(db) {
    console.log('\n💰 Migrating Proposals...');
    const proposals = await db.collection('proposals').find({}).toArray();
    let count = 0;
    for (const doc of proposals) {
        await prisma.proposal.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                title: doc.title,
                companyId: doc.company_id,
                createdById: doc.created_by,
                lineItems: JSON.stringify(doc.line_items || []),
                discountPercent: doc.discount_percent || 0,
                taxPercent: doc.tax_percent || 20,
                notes: doc.notes,
                validUntil: doc.valid_until ? new Date(doc.valid_until) : null,
                status: doc.status || 'draft',
                createdAt: new Date(doc.created_at),
                updatedAt: new Date(doc.updated_at || doc.created_at)
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} proposals.`);
}
async function migrateGuestRequests(db, defaultCompanyId) {
    console.log('\n🛎️ Migrating Guest Requests...');
    const requests = await db.collection('crm_requests').find({}).toArray();
    let count = 0;
    for (const doc of requests) {
        await prisma.guestRequest.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                guestName: doc.guest_name,
                roomNumber: doc.room_number,
                guestPhone: doc.guest_phone,
                originalMessage: doc.original_message,
                translatedMessage: doc.translated_message,
                detectedLanguage: doc.detected_language,
                department: doc.department,
                priority: doc.priority || 'medium',
                status: doc.status || 'pending',
                source: doc.source || 'manual',
                assignedToId: doc.assigned_to,
                resolutionNotes: doc.resolution_notes,
                notes: doc.notes,
                whatsappSent: doc.whatsapp_sent || false,
                createdAt: new Date(doc.created_at),
                updatedAt: new Date(doc.updated_at || doc.created_at),
                resolvedAt: doc.resolved_at ? new Date(doc.resolved_at) : null,
                companyId: doc.company_id || defaultCompanyId
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} guest requests.`);
}
async function migrateGuests(db, defaultCompanyId) {
    console.log('\n👤 Migrating CRM Guests...');
    const guests = await db.collection('crm_guests').find({}).toArray();
    let count = 0;
    for (const doc of guests) {
        await prisma.guest.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                name: doc.name,
                roomNumber: doc.room_number,
                phone: doc.phone,
                email: doc.email,
                checkInDate: doc.check_in_date ? new Date(doc.check_in_date) : new Date(),
                checkOutDate: doc.check_out_date ? new Date(doc.check_out_date) : null,
                notes: doc.notes,
                welcomeSent: doc.welcome_sent || false,
                createdAt: new Date(doc.created_at),
                updatedAt: new Date(doc.created_at),
                companyId: doc.company_id || defaultCompanyId
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} guests.`);
}
async function migrateBarStock(db, defaultCompanyId) {
    console.log('\n🍺 Migrating Bar Stock...');
    const stocks = await db.collection('bar_stocks').find({}).toArray();
    let count = 0;
    const barIds = Array.from(new Set(stocks.map((s) => s.bar_id)));
    for (const barId of barIds) {
        await prisma.bar.upsert({
            where: { id: barId },
            update: {},
            create: {
                id: barId,
                name: barId.charAt(0).toUpperCase() + barId.slice(1) + ' Bar',
                companyId: defaultCompanyId
            }
        });
    }
    for (const doc of stocks) {
        await prisma.barStock.upsert({
            where: {
                barId_date: {
                    barId: doc.bar_id,
                    date: doc.date
                }
            },
            update: {},
            create: {
                barId: doc.bar_id,
                date: doc.date,
                euroRate: doc.euro_rate || 35.5,
                items: JSON.stringify(doc.items || []),
                updatedById: doc.updated_by,
                createdAt: new Date(doc.updated_at || Date.now()),
                updatedAt: new Date(doc.updated_at || Date.now())
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} bar stock records.`);
}
async function migrateReservations(db, defaultCompanyId) {
    console.log('\n🍽️ Migrating Reservations...');
    const reservations = await db.collection('guest_reservations').find({}).toArray();
    let count = 0;
    for (const doc of reservations) {
        await prisma.reservation.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                guestName: doc.guest_name,
                roomNumber: doc.room_number,
                phone: doc.phone,
                restaurant: doc.restaurant || 'main',
                date: doc.date,
                time: doc.time,
                guestsCount: doc.guests_count || 2,
                notes: doc.notes,
                status: doc.status || 'pending',
                whatsappSent: doc.whatsapp_sent || false,
                createdAt: new Date(doc.created_at),
                updatedAt: new Date(doc.created_at),
                companyId: doc.company_id || defaultCompanyId
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} reservations.`);
}
async function migrateReviews(db, defaultCompanyId) {
    console.log('\n⭐ Migrating Reviews...');
    const reviews = await db.collection('guest_reviews').find({}).toArray();
    let count = 0;
    for (const doc of reviews) {
        await prisma.review.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                externalId: doc.external_id,
                platform: doc.platform || 'manual',
                guestName: doc.guest_name,
                rating: doc.rating || 5,
                title: doc.title,
                content: doc.content,
                date: doc.date,
                relativeTime: doc.relative_time,
                profilePhoto: doc.profile_photo,
                response: doc.response,
                url: doc.url,
                createdAt: new Date(doc.created_at),
                updatedAt: new Date(doc.created_at),
                companyId: doc.company_id || defaultCompanyId
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} reviews.`);
}
async function migrateMenuItems(db, defaultCompanyId) {
    console.log('\n🥗 Migrating Menu Items...');
    const items = await db.collection('menu_items').find({}).toArray();
    let count = 0;
    for (const doc of items) {
        await prisma.menuItem.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                restaurantId: doc.restaurant_id,
                name: doc.name,
                description: doc.description,
                price: doc.price || 0,
                category: doc.category || 'main',
                imageUrl: doc.image_url,
                createdAt: new Date(doc.created_at),
                updatedAt: new Date(doc.updated_at || doc.created_at),
                companyId: doc.company_id || defaultCompanyId
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} menu items.`);
}
async function migrateInventory(db) {
    console.log('\n💻 Migrating Inventory...');
    const items = await db.collection('inventory').find({}).toArray();
    let count = 0;
    for (const doc of items) {
        await prisma.inventoryItem.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                companyId: doc.company_id,
                deviceType: doc.device_type || 'pc',
                deviceName: doc.device_name,
                brand: doc.brand,
                model: doc.model,
                serialNumber: doc.serial_number,
                macAddress: doc.mac_address,
                ipAddress: doc.ip_address,
                userName: doc.user_name,
                username: doc.username,
                password: doc.password,
                location: doc.location,
                notes: doc.notes,
                quantity: doc.quantity || 1,
                createdAt: new Date(doc.created_at),
                updatedAt: new Date(doc.updated_at || doc.created_at)
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} inventory items.`);
}
async function migrateNotifications(db) {
    console.log('\n🔔 Migrating Notifications...');
    const notifications = await db.collection('notifications').find({}).toArray();
    let count = 0;
    for (const doc of notifications) {
        let userId = doc.user_id;
        if (userId === 'admin') {
            const admin = await prisma.user.findFirst({ where: { role: 'admin' } });
            if (admin) {
                userId = admin.id;
            }
            else {
                continue;
            }
        }
        await prisma.notification.upsert({
            where: { id: doc.id },
            update: {},
            create: {
                id: doc.id,
                userId: userId,
                title: doc.title,
                message: doc.message,
                type: doc.notification_type || 'info',
                isRead: doc.is_read || false,
                createdAt: new Date(doc.created_at)
            }
        });
        count++;
    }
    console.log(`✅ Migrated ${count} notifications.`);
}
async function extractFiles(db) {
    console.log('\n📁 Extracting Files from MongoDB to Disk...');
    const files = await db.collection('files').find({}).toArray();
    const uploadDir = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
    }
    let count = 0;
    for (const doc of files) {
        if (doc.data) {
            const filePath = path.join(uploadDir, doc.filename);
            const buffer = Buffer.from(doc.data, 'base64');
            fs.writeFileSync(filePath, buffer);
            count++;
        }
    }
    console.log(`✅ Extracted ${count} files to ${uploadDir}.`);
}
main();
//# sourceMappingURL=migrate-data.js.map