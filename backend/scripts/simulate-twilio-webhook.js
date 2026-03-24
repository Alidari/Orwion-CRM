"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const WEBHOOK_URL_STATUS = 'http://localhost:8001/api/integrations/whatsapp/webhooks/status';
const WEBHOOK_URL_INBOUND = 'http://localhost:8001/api/integrations/whatsapp/webhooks/inbound';
async function main() {
    console.log('--- Simulating Twilio Webhooks ---');
    const company = await prisma.company.findFirst();
    if (!company) {
        console.error('No company found in the database. Please run seed script or create one first.');
        process.exit(1);
    }
    let guest = await prisma.guest.findFirst({ where: { phone: '905551234567' } });
    if (!guest) {
        guest = await prisma.guest.create({
            data: {
                companyId: company.id,
                name: 'Webhook Test Misafiri',
                roomNumber: 'W-100',
                phone: '905551234567',
                checkInDate: new Date(),
            }
        });
        console.log(`Created dummy guest: ${guest.name} (${guest.id})`);
    }
    else {
        console.log(`Found existing dummy guest: ${guest.name} (${guest.id})`);
    }
    console.log('\n--- 1. Testing Outbound Status Callback ---');
    const mockSid = 'SM' + Math.random().toString(36).substring(2, 15);
    await prisma.whatsappMessage.create({
        data: {
            companyId: company.id,
            guestId: guest.id,
            direction: 'outbound',
            status: 'queued',
            content: 'Hello, this is a test outbound message.',
            twilioMessageSid: mockSid
        }
    });
    console.log(`Created outbound message in DB with queued status. SID: ${mockSid}`);
    await new Promise(resolve => setTimeout(resolve, 500));
    const statusPayload = {
        MessageSid: mockSid,
        MessageStatus: 'delivered',
        To: `whatsapp:+${guest.phone}`,
        From: 'whatsapp:+1234567890'
    };
    console.log(`Sending simulated status callback via HTTP: ${JSON.stringify(statusPayload)}`);
    try {
        await axios_1.default.post(WEBHOOK_URL_STATUS, statusPayload);
        console.log('Status callback POST successful.');
    }
    catch (e) {
        console.error('Status callback POST failed:', e.message);
    }
    const updatedMessage = await prisma.whatsappMessage.findUnique({ where: { twilioMessageSid: mockSid } });
    console.log(`Verification: Message status in DB is now: ${updatedMessage?.status} (Expected: delivered)`);
    console.log('\n--- 2. Testing Inbound Message (Guest replies) ---');
    const inboundSid = 'IM' + Math.random().toString(36).substring(2, 15);
    const inboundPayload = {
        MessageSid: inboundSid,
        From: `whatsapp:+${guest.phone}`,
        To: 'whatsapp:+1234567890',
        Body: 'Merhaba, test mesajını aldım. İstek oluşturmak istiyorum.'
    };
    console.log(`Sending simulated inbound webhook via HTTP: ${JSON.stringify(inboundPayload)}`);
    try {
        await axios_1.default.post(WEBHOOK_URL_INBOUND, inboundPayload);
        console.log('Inbound webhook POST successful.');
    }
    catch (e) {
        console.error('Inbound webhook POST failed:', e.message);
    }
    const savedInboundMsg = await prisma.whatsappMessage.findUnique({ where: { twilioMessageSid: inboundSid } });
    const conversation = await prisma.whatsappConversation.findUnique({
        where: { companyId_guestId: { companyId: company.id, guestId: guest.id } }
    });
    console.log(`Verification: Inbound Message saved in DB: ${savedInboundMsg ? 'YES' : 'NO'}`);
    console.log(`Verification: Conversation created/updated: ${conversation ? 'YES' : 'NO'} (Last message: ${conversation?.lastMessageAt})`);
    await prisma.$disconnect();
    console.log('\n--- Simulation Completed ---');
}
main().catch(console.error);
//# sourceMappingURL=simulate-twilio-webhook.js.map