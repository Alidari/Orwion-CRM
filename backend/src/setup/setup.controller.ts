import { Controller, Get, Post, Body, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { SetupService } from './setup.service';

@Controller('setup')
export class SetupController {
    constructor(private readonly setupService: SetupService) { }

    @Get('status')
    async getStatus() {
        const isInitialized = await this.setupService.checkIsInitialized();
        return { isInitialized };
    }

    @Post('init')
    async initialize(@Body() initData: any) {
        const isInitialized = await this.setupService.checkIsInitialized();
        if (isInitialized) {
            throw new BadRequestException('Sistem zaten kurulmuş.');
        }

        return this.setupService.initializeSystem(initData);
    }
}
