const axios = require('axios');
const fs = require('fs');
const dotenv = require('dotenv');
dotenv.config();

async function run() {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (!accountSid) {
        console.log('No Twilio credentials');
        return;
    }

    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();

    const template = await prisma.whatsappTemplate.findFirst({
        where: { id: '440448a0-f229-4971-bebd-899a373fc9b4' }
    });

    if (!template) {
        console.log('Template not found');
        return;
    }

    console.log('Template ID:', template.id);
    console.log('Twilio SID:', template.twilioTemplateId);

    if (!template.twilioTemplateId) {
        console.log('No Twilio SID');
        return;
    }

    const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
    const headers = { 'Authorization': `Basic ${auth}` };
    const url = `https://content.twilio.com/v1/Content/${template.twilioTemplateId}/ApprovalRequests`;

    try {
        const res = await axios.get(url, { headers });
        console.log('Success!', JSON.stringify(res.data, null, 2));
    } catch (e) {
        console.log('Error:', e.message);
        console.log('Response:', e.response?.data);
    }
}
run();
