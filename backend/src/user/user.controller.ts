import { Controller, Get, Post, Body, Param, Delete, UseGuards } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('api/users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UserController {
    constructor(private readonly userService: UserService) { }

    @Get()
    @Roles('admin')
    findAll() {
        return this.userService.findAll();
    }

    @Get('technicians')
    findTechnicians() {
        return this.userService.findTechnicians();
    }

    @Post('create')
    @Roles('admin')
    create(@Body() body: any) {
        return this.userService.create(body);
    }

    @Delete(':id')
    @Roles('admin')
    remove(@Param('id') id: string) {
        return this.userService.remove(id);
    }
}
