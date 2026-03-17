import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
    const messages = await prisma.whatsappMessage.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5
    });
    console.log("Latest messages:", messages);
}
check().finally(() => process.exit(0));
