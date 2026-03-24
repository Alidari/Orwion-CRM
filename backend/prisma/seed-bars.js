"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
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
    const company = await prisma.company.findFirst();
    if (!company) {
        console.error('No company found to associate bars with. Please seed companies first.');
        process.exit(1);
    }
    for (const bar of BARS) {
        await prisma.bar.upsert({
            where: { id: bar.id },
            update: {},
            create: {
                ...bar,
                companyId: company.id
            },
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
//# sourceMappingURL=seed-bars.js.map