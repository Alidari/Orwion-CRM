"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("./src/app.module");
const whatsapp_template_service_1 = require("./src/integrations/whatsapp/whatsapp-template.service");
async function bootstrap() {
    const app = await core_1.NestFactory.createApplicationContext(app_module_1.AppModule);
    const service = app.get(whatsapp_template_service_1.WhatsappTemplateService);
    console.log("Testing processRuleAndSend...");
    try {
        const res = await service.processRuleAndSend('3f2fd50a-2588-477d-b50e-af5825ba6c42', 'GUEST_CREATED', '+905050995019', { 1: "Ali Darı", roomNumber: "101" }, '57fb226d-22c4-4415-b594-a027e0c48176');
        console.log("Result:", res);
    }
    catch (err) {
        console.error("Error:", err);
    }
    await app.close();
    process.exit(0);
}
bootstrap();
//# sourceMappingURL=test-send.js.map