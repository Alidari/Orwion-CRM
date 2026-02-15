import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const BARS = [
    { id: 'lobby', name: 'Lobby Bar' },
    { id: 'servis', name: 'Servis Bar' },
    { id: 'vitamin', name: 'Vitamin Bar' },
    { id: 'havuz', name: 'Havuz Bar' },
    { id: 'plaj', name: 'Plaj Bar' },
    { id: 'amfi', name: 'Amfi Bar' },
    { id: 'teras', name: 'Teras Bar' },
];

async function main() {
    console.log('Seeding bars...');
    for (const bar of BARS) {
        await prisma.bar.upsert({
            where: { id: bar.id },
            update: {},
            create: bar,
        });
        console.log(`- ${bar.name} ensured.`);
    }
    console.log('Seeding finished.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
