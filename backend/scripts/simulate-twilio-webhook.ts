import axios from 'axios';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const WEBHOOK_URL_STATUS = 'http://localhost:8001/api/integrations/whatsapp/webhooks/status';
const WEBHOOK_URL_INBOUND = 'http://localhost:8001/api/integrations/whatsapp/webhooks/inbound';

async function main() {
    console.log('--- Simulating Twilio Webhooks ---');

    // 1. Create a dummy guest to test with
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
                phone: '905551234567',
            }
        });
        await prisma.guestReservation.create({
            data: {
                guestId: guest.id,
                roomNumber: 'W-100',
                checkInDate: new Date(),
                status: 'active',
                companyId: company.id,
            }
        });
        console.log(`Created dummy guest: ${guest.name} (${guest.id})`);
    } else {
        console.log(`Found existing dummy guest: ${guest.name} (${guest.id})`);
    }

    // 2. Simulate OUTBOUND MESSAGE sent by our system and TWILIO STATUS CALLBACK
    console.log('\n--- 1. Testing Outbound Status Callback ---');
    const mockSid = 'SM' + Math.random().toString(36).substring(2, 15);

    // Create initial message in DB (what our service does internally)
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

    // Wait a sec for realistic flow
    await new Promise(resolve => setTimeout(resolve, 500));

    // Simulate Twilio 'delivered' callback
    const statusPayload = {
        MessageSid: mockSid,
        MessageStatus: 'delivered',
        To: `whatsapp:+${guest.phone}`,
        From: 'whatsapp:+1234567890'
    };

    console.log(`Sending simulated status callback via HTTP: ${JSON.stringify(statusPayload)}`);
    try {
        await axios.post(WEBHOOK_URL_STATUS, statusPayload);
        console.log('Status callback POST successful.');
    } catch (e) {
        console.error('Status callback POST failed:', e.message);
    }

    // Verify DB update
    const updatedMessage = await prisma.whatsappMessage.findUnique({ where: { twilioMessageSid: mockSid } });
    console.log(`Verification: Message status in DB is now: ${updatedMessage?.status} (Expected: delivered)`);


    // 3. Simulate INBOUND MESSAGE from Twilio
    console.log('\n--- 2. Testing Inbound Message (Guest replies) ---');
    const inboundSid = 'IM' + Math.random().toString(36).substring(2, 15);
    const inboundPayload = {
        MessageSid: inboundSid,
        From: `whatsapp:+${guest.phone}`,
        To: 'whatsapp:+1234567890',
        Body: 'Merhaba, test mesajını aldım. İstek oluşturmak istiyorum.' // The reply
    };

    console.log(`Sending simulated inbound webhook via HTTP: ${JSON.stringify(inboundPayload)}`);
    try {
        await axios.post(WEBHOOK_URL_INBOUND, inboundPayload);
        console.log('Inbound webhook POST successful.');
    } catch (e) {
        console.error('Inbound webhook POST failed:', e.message);
    }

    // Verify DB update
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
