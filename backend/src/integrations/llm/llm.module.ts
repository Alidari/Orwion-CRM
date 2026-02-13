import { Module, Global } from '@nestjs/common';
import { TranslationService } from './translation.service';
import { ConfigModule } from '@nestjs/config';

@Global()
@Module({
    imports: [ConfigModule],
    providers: [TranslationService],
    exports: [TranslationService],
})
export class LlmModule { }
