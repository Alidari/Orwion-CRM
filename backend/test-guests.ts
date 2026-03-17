import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
    const guests = await prisma.guest.findMany({
        orderBy: { createdAt: 'desc' },
        take: 3
    });
    console.log("Latest guests:", guests);
}
check().finally(() => process.exit(0));
