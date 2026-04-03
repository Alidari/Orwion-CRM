import { Controller, Get, Post, Body, Put, Param, Delete, UseGuards, Patch, Query } from '@nestjs/common';
import { CompanyService } from './company.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

@Controller('companies')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CompanyController {
    constructor(private readonly companyService: CompanyService) { }

    @Post()
    @Roles('super_admin')
    create(@Body() createCompanyDto: CreateCompanyDto) {
        return this.companyService.create(createCompanyDto);
    }

    @Get()
    @Roles('super_admin')
    async findAll(@Query('includeDemo') includeDemo?: string) {
        const companies = await this.companyService.findAll(includeDemo === 'true');
        // Attach remainingDays for demo companies so frontend can display countdown
        return companies.map(c => {
            if (!c.isDemo || !c.demoExpiresAt) return c;
            const remainingMs = (c.demoExpiresAt as Date).getTime() - Date.now();
            const remainingDays = Math.ceil(remainingMs / 86400000);
            return { ...c, remainingDays };
        });
    }

    @Get(':id')
    @Roles('super_admin', 'admin')
    findOne(@Param('id') id: string) {
        return this.companyService.findOne(id);
    }

    @Patch(':id')
    @Roles('super_admin', 'admin')
    update(@Param('id') id: string, @Body() updateCompanyDto: UpdateCompanyDto) {
        // We could add logic here to ensure admin doesn't update other companies,
        // but TenantInterceptor handles the context and we trust roles + IDs for now.
        return this.companyService.update(id, updateCompanyDto);
    }

    @Delete(':id')
    @Roles('super_admin')
    remove(@Param('id') id: string) {
        return this.companyService.remove(id);
    }
}
