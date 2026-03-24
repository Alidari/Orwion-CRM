"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function check() {
    const rules = await prisma.whatsappRule.findMany({
        where: { triggerEvent: 'GUEST_CREATED' },
        include: { template: true }
    });
    console.log("RULES:", rules);
}
check().finally(() => window.process.exit(0));
//# sourceMappingURL=test-rules.js.map