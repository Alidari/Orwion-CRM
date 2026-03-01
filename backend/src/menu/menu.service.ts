import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMenuItemDto, UpdateMenuItemDto } from './dto/menu.dto';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class MenuService {
    private readonly RESTAURANTS = [
        { id: 'pruva', name: 'Pruva Restaurant', description: 'Deniz manzaralı ana restoran' },
        { id: 'filika', name: 'Filika Restaurant', description: 'Akdeniz mutfağı' },
        { id: 'italian', name: 'Italian Restaurant', description: 'İtalyan mutfağı' },
    ];

    constructor(private prisma: PrismaService) { }

    async getRestaurants(user: any) {
        const restaurantsWithItems = await Promise.all(
            this.RESTAURANTS.map(async (restaurant) => {
                const where: any = { restaurantId: restaurant.id };
                TenantHelper.applyCompanyFilter(where, user);
                const items = await this.prisma.menuItem.findMany({
                    where,
                    orderBy: { category: 'asc' },
                });
                return {
                    ...restaurant,
                    menuItems: items,
                    itemCount: items.length,
                };
            }),
        );
        return restaurantsWithItems;
    }

    async getMenu(restaurantId: string, user: any) {
        const where: any = { restaurantId };
        TenantHelper.applyCompanyFilter(where, user);
        return this.prisma.menuItem.findMany({
            where,
            orderBy: { category: 'asc' },
        });
    }

    async createItem(dto: CreateMenuItemDto, user: any) {
        return this.prisma.menuItem.create({
            data: {
                ...dto,
                companyId: user.effectiveCompanyId || user.companyId
            },
        });
    }

    async updateItem(id: string, dto: UpdateMenuItemDto, user: any) {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const check = await this.prisma.menuItem.findFirst({ where });
        if (!check) throw new NotFoundException('Menu item not found');

        return await this.prisma.menuItem.update({
            where: { id: check.id },
            data: dto,
        });
    }

    async deleteItem(id: string, user: any) {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const check = await this.prisma.menuItem.findFirst({ where });
        if (!check) throw new NotFoundException('Menu item not found');

        await this.prisma.menuItem.delete({
            where: { id: check.id },
        });
        return { message: 'Deleted' };
    }

    async uploadImage(id: string, imageUrl: string, user: any) {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const check = await this.prisma.menuItem.findFirst({ where });
        if (!check) throw new NotFoundException('Menu item not found');

        return await this.prisma.menuItem.update({
            where: { id: check.id },
            data: { imageUrl },
        });
    }
}
