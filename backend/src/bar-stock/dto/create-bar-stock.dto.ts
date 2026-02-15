import { IsString, IsNumber, IsArray, ValidateNested, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class BarStockItemDto {
    @IsString()
    productName: string;

    @IsString()
    @IsOptional()
    unit?: string = 'Adet';

    @IsNumber()
    @IsOptional()
    yesterdayRemaining?: number = 0;

    @IsNumber()
    @IsOptional()
    received?: number = 0;

    @IsNumber()
    @IsOptional()
    todayCount?: number = 0;

    @IsNumber()
    @IsOptional()
    consumption?: number = 0;

    @IsNumber()
    @IsOptional()
    unitPriceTl?: number = 0;

    @IsNumber()
    @IsOptional()
    totalCostTl?: number = 0;

    @IsNumber()
    @IsOptional()
    totalCostEur?: number = 0;
}

export class CreateBarStockDto {
    @IsString()
    date: string;

    @IsNumber()
    @IsOptional()
    euroRate?: number = 35.5;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BarStockItemDto)
    items: BarStockItemDto[];
}
