import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Modules } from '../auth/decorators/modules.decorator';
import { ModulesGuard } from '../auth/guards/modules.guard';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
@Modules('it-consulting')
export class InventoryController {
    constructor(private readonly inventoryService: InventoryService) { }

    @Post()
    @Roles('admin')
    create(@Body() createInventoryDto: CreateInventoryDto, @Request() req) {
        return this.inventoryService.create(createInventoryDto, req.user);
    }

    @Get()
    findAll(@Query() query: any, @Request() req) {
        return this.inventoryService.findAll(query, req.user);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @Request() req) {
        return this.inventoryService.findOne(id, req.user);
    }

    @Patch(':id')
    @Roles('admin')
    update(@Param('id') id: string, @Body() updateInventoryDto: UpdateInventoryDto, @Request() req) {
        return this.inventoryService.update(id, updateInventoryDto, req.user);
    }

    @Delete(':id')
    @Roles('admin')
    remove(@Param('id') id: string, @Request() req) {
        return this.inventoryService.remove(id, req.user);
    }
}
