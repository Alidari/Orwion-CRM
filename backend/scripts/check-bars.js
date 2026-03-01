
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
    const bars = await prisma.bar.findMany({
        include: { company: true }
    });
    console.log('Bars in DB:', JSON.stringify(bars, null, 2));
    process.exit(0);
}

check().catch(e => {
    console.error(e);
    process.exit(1);
});
