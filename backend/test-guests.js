"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function check() {
    const guests = await prisma.guest.findMany({
        orderBy: { createdAt: 'desc' },
        take: 3
    });
    console.log("Latest guests:", guests);
}
check().finally(() => process.exit(0));
//# sourceMappingURL=test-guests.js.map