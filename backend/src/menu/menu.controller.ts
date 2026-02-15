import {
    Controller,
    Get,
    Post,
    Body,
    Put,
    Param,
    Delete,
    UseGuards,
    UseInterceptors,
    UploadedFile,
    Request,
} from '@nestjs/common';
import { MenuService } from './menu.service';
import { CreateMenuItemDto, UpdateMenuItemDto } from './dto/menu.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('api')
@UseGuards(JwtAuthGuard)
export class MenuController {
    constructor(private readonly menuService: MenuService) { }

    @Get('restaurants')
    getRestaurants(@Request() req) {
        return this.menuService.getRestaurants(req.user);
    }

    @Get('restaurants/:restaurantId/menu')
    getMenu(@Param('restaurantId') restaurantId: string, @Request() req) {
        return this.menuService.getMenu(restaurantId, req.user);
    }

    @Post('restaurants/:restaurantId/menu')
    createItem(@Param('restaurantId') restaurantId: string, @Body() dto: CreateMenuItemDto, @Request() req) {
        dto.restaurantId = restaurantId;
        return this.menuService.createItem(dto, req.user);
    }

    @Put('restaurants/menu/:id')
    updateItem(@Param('id') id: string, @Body() dto: UpdateMenuItemDto, @Request() req) {
        return this.menuService.updateItem(id, dto, req.user);
    }

    @Delete('restaurants/menu/:id')
    deleteItem(@Param('id') id: string, @Request() req) {
        return this.menuService.deleteItem(id, req.user);
    }

    @Post('restaurants/menu/:id/upload-image')
    @UseInterceptors(FileInterceptor('file'))
    async uploadImage(@Param('id') id: string, @UploadedFile() file: any, @Request() req) {
        // For now, simple base64 or similar check
        if (file) {
            const base64Image = file.buffer.toString('base64');
            const imageUrl = `data:${file.mimetype};base64,${base64Image}`;
            return this.menuService.uploadImage(id, imageUrl, req.user);
        }
        return { message: 'No file uploaded' };
    }
}
