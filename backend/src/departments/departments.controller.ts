import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DepartmentsService } from './departments.service';
import { CreateDepartmentDto, UpdateDepartmentDto, ReorderDepartmentsDto } from './dto/department.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { User } from '@prisma/client';

@ApiTags('Departments')
@ApiBearerAuth()
@Controller('departments')
@UseGuards(JwtAuthGuard)
export class DepartmentsController {
    constructor(private readonly departmentsService: DepartmentsService) {}

    @Get()
    @ApiOperation({ summary: 'Şirketin aktif departmanlarını listele (sidebar için)' })
    findAll(@CurrentUser() user: User) {
        return this.departmentsService.findAll(user);
    }

    @Get('all')
    @ApiOperation({ summary: 'Tüm departmanları listele (pasif dahil, admin ayarlar için)' })
    @UseGuards(RolesGuard)
    @Roles('admin', 'super_admin')
    findAllAdmin(@CurrentUser() user: User) {
        return this.departmentsService.findAllAdmin(user);
    }

    @Post()
    @ApiOperation({ summary: 'Yeni departman oluştur' })
    @UseGuards(RolesGuard)
    @Roles('admin', 'super_admin')
    create(@Body() dto: CreateDepartmentDto, @CurrentUser() user: User) {
        return this.departmentsService.create(dto, user);
    }

    @Patch('reorder')
    @ApiOperation({ summary: 'Departman sıralamasını güncelle' })
    @UseGuards(RolesGuard)
    @Roles('admin', 'super_admin')
    reorder(@Body() dto: ReorderDepartmentsDto, @CurrentUser() user: User) {
        return this.departmentsService.reorder(dto.ids, user);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Departman güncelle' })
    @UseGuards(RolesGuard)
    @Roles('admin', 'super_admin')
    update(@Param('id') id: string, @Body() dto: UpdateDepartmentDto, @CurrentUser() user: User) {
        return this.departmentsService.update(id, dto, user);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Departman sil' })
    @UseGuards(RolesGuard)
    @Roles('admin', 'super_admin')
    delete(@Param('id') id: string, @CurrentUser() user: User) {
        return this.departmentsService.delete(id, user);
    }
}
