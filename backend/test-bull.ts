import Queue from 'bull';

const outboundQueue = new Queue('whatsapp-outbound', 'redis://127.0.0.1:6379');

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
