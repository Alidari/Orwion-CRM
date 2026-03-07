import { IsString, IsOptional, IsNumber, IsUrl } from 'class-validator';

export class CreateMenuItemDto {
    @IsString()
    @IsOptional()
    restaurantId?: string;

    @IsString()
    name: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsNumber()
    @IsOptional()
    price?: number = 0;

    @IsString()
    @IsOptional()
    category?: string = 'main'; // starter, main, dessert, drink

    @IsUrl()
    @IsOptional()
    imageUrl?: string;
}

export class UpdateMenuItemDto {
    @IsString()
    @IsOptional()
    name?: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsNumber()
    @IsOptional()
    price?: number;

    @IsString()
    @IsOptional()
    category?: string;

    @IsUrl()
    @IsOptional()
    imageUrl?: string;
}
