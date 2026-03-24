import { Controller, Get, Post, Body, Param, Delete, UseGuards, Request, Patch } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UserController {
    constructor(private readonly userService: UserService) { }

    @Get()
    @Roles('admin', 'manager')
    findAll(@Request() req) {
        return this.userService.findAll(req.user);
    }

    @Get('technicians')
    findTechnicians(@Request() req) {
        return this.userService.findTechnicians(req.user);
    }

    @Get(':id')
    @Roles('admin', 'manager')
    findOne(@Param('id') id: string, @Request() req) {
        return this.userService.findOneById(id, req.user);
    }

    @Post('create')
    @Roles('admin', 'manager')
    create(@Body() body: any, @Request() req) {
        return this.userService.create(body, req.user);
    }

    @Patch(':id')
    @Roles('admin', 'manager')
    update(@Param('id') id: string, @Body() body: any, @Request() req) {
        return this.userService.update(id, body, req.user);
    }

    @Delete(':id')
    @Roles('admin', 'manager')
    remove(@Param('id') id: string, @Request() req) {
        return this.userService.remove(id, req.user);
    }
}
