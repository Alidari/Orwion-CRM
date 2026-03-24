import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { AssetService } from './asset.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Modules } from '../auth/decorators/modules.decorator';
import { ModulesGuard } from '../auth/guards/modules.guard';
import { CreateAssetDto } from './dto/create-asset.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';

@Controller('assets')
@UseGuards(JwtAuthGuard, RolesGuard, ModulesGuard)
@Modules('it-consulting')
export class AssetController {
    constructor(private readonly assetService: AssetService) { }

    @Post()
    @Roles('admin')
    create(@Body() createAssetDto: CreateAssetDto, @Request() req) {
        return this.assetService.create(createAssetDto, req.user);
    }

    @Get()
    findAll(@Query() query: any, @Request() req) {
        return this.assetService.findAll(query, req.user);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @Request() req) {
        return this.assetService.findOne(id, req.user);
    }

    @Patch(':id')
    @Roles('admin')
    update(@Param('id') id: string, @Body() updateAssetDto: UpdateAssetDto, @Request() req) {
        return this.assetService.update(id, updateAssetDto, req.user);
    }

    @Delete(':id')
    @Roles('admin')
    remove(@Param('id') id: string, @Request() req) {
        return this.assetService.remove(id, req.user);
    }
}
