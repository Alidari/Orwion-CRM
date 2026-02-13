import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { GuestRequestService } from '../guest-request/guest-request.service';

async function bootstrap() {
    const app = await NestFactory.createApplicationContext(AppModule);
    const service = app.get(GuestRequestService);

    console.log('🚀 Starting Integration Test...');

    const testData = {
        guestName: 'Integration Tester',
        roomNumber: 'TEST-101',
        guestPhone: '+905320000000', // Dummy number, might fail if not opted-in
        originalMessage: 'Can you please send some fresh towels to my room?',
        department: 'housekeeping',
        priority: 'medium'
    };

    try {
        console.log('📝 Creating Guest Request...');
        const request = await service.create(testData);

        console.log('✅ Request Created Successfully!');
        console.log('--------------------------------');
        console.log(`🆔 ID: ${request.id}`);
        console.log(`📝 Original Message: ${request.originalMessage}`);
        console.log(`🌍 Translated Message: ${request.translatedMessage}`);
        console.log(`🤖 Detected Language: ${request.detectedLanguage}`);
        console.log('--------------------------------');

        if (request.translatedMessage) {
            console.log('✅ Gemini Integration works: Translation received.');
        } else {
            console.error('❌ Gemini Integration failed: No translation received.');
        }

    } catch (error) {
        console.error('❌ Test Failed:', error);
    } finally {
        await app.close();
    }
}

bootstrap();
