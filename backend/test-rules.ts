import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
    const rules = await prisma.whatsappRule.findMany({
        where: { triggerEvent: 'GUEST_CREATED' },
        include: { template: true }
    });
    console.log("RULES:", rules);

    // Check if there are any jobs in queue
    // but without BullMQ it's harder, let's just see if rule exists
}
check().finally(() => window.process.exit(0));
