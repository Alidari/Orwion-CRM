"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function check() {
    const messages = await prisma.whatsappMessage.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5
    });
    console.log("Latest messages:", messages);
}
check().finally(() => process.exit(0));
//# sourceMappingURL=test-msg.js.map