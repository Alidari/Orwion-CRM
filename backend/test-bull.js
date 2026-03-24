"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bull_1 = __importDefault(require("bull"));
const outboundQueue = new bull_1.default('whatsapp-outbound', 'redis://127.0.0.1:6379');
async function check() {
    const active = await outboundQueue.getActive();
    const waiting = await outboundQueue.getWaiting();
    const failed = await outboundQueue.getFailed();
    const delayed = await outboundQueue.getDelayed();
    console.log(`Active: ${active.length}`);
    console.log(`Waiting: ${waiting.length}`);
    console.log(`Failed: ${failed.length}`);
    console.log(`Delayed: ${delayed.length}`);
    if (failed.length > 0) {
        console.log("Last failed error:", failed[0].failedReason);
    }
}
check().then(() => process.exit(0));
//# sourceMappingURL=test-bull.js.map