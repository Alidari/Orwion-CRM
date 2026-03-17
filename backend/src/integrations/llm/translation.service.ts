import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class TranslationService {
    private genAI: GoogleGenerativeAI;
    private readonly logger = new Logger(TranslationService.name);

    constructor(private configService: ConfigService) {
        const apiKey = this.configService.get<string>('GEMINI_API_KEY');
        if (apiKey) {
            this.genAI = new GoogleGenerativeAI(apiKey);
        } else {
            this.logger.warn('GEMINI_API_KEY not found. Translation will be mocked.');
        }
    }

    async translateToTurkish(text: string): Promise<string> {
        return this.translate(text, 'Turkish');
    }

    async translate(text: string, targetLanguage: string): Promise<string> {
        if (!this.genAI) {
            this.logger.warn(`Mocking translation to ${targetLanguage}`);
            return `[MOCK ${targetLanguage.toUpperCase()}] ${text}`;
        }

        try {
            const model = this.genAI.getGenerativeModel({ model: 'gemini-flash-latest' });
            const prompt = `Translate the following text to ${targetLanguage}. Only provide the translation, no explanations:\n\n${text}`;

            const result = await model.generateContent(prompt);
            const response = await result.response;
            const translation = response.text();

            this.logger.log(`Translated text to ${targetLanguage}: ${translation}`);
            return translation.trim();
        } catch (error) {
            this.logger.error(`Failed to translate text to ${targetLanguage}`, error.stack);
            return text; // Return original on error
        }
    }
}
