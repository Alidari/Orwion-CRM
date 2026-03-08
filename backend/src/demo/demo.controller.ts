import { Controller, Post, Delete, Get, Param, Body, UseGuards, Patch } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { IsString, IsEmail, IsOptional, IsInt, Min, Max } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { DemoService } from './demo.service';

class CreateDemoDtoBody {
    @ApiProperty({ example: 'Grand Örnek Otel' })
    @IsString()
    hotelName: string;

    @ApiProperty({ example: 'admin@ornekhotel.com' })
    @IsEmail()
    adminEmail: string;

    @ApiProperty({ example: 'Ahmet Yılmaz' })
    @IsString()
    adminName: string;

    @ApiProperty({ example: 14, required: false })
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(90)
    durationDays?: number;
}


@ApiTags('Demo')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('demo')
export class DemoController {
    constructor(private readonly demoService: DemoService) { }

    @Post('create')
    @Roles('super_admin')
    @ApiOperation({ summary: 'Yeni demo hesabı oluştur ve tüm verileri seed et' })
    create(@Body() dto: CreateDemoDtoBody) {
        return this.demoService.createDemo(dto);
    }

    @Delete(':id/cleanup')
    @Roles('super_admin')
    @ApiOperation({ summary: 'Demo hesabı ve tüm verilerini sil (kullanıcıları oturumdan atar)' })
    cleanup(@Param('id') id: string) {
        return this.demoService.cleanupDemo(id);
    }

    @Patch(':id/expire')
    @Roles('super_admin')
    @ApiOperation({ summary: 'Demo süresini anında bitir ve tüm kullanıcıları oturumdan at' })
    expire(@Param('id') id: string) {
        return this.demoService.expireDemo(id);
    }

    @Get('list')
    @Roles('super_admin')
    @ApiOperation({ summary: 'Tüm demo hesapları listele (kalan gün dahil)' })
    list() {
        return this.demoService.listDemos();
    }
}
