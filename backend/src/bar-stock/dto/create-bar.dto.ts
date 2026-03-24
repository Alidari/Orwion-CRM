import { IsString, IsOptional, IsNumber } from 'class-validator';

export class CreateBarDto {
    @IsString()
    name: string;

    @IsString()
    @IsOptional()
    location?: string;

    @IsString()
    @IsOptional()
    slug?: string;

    @IsString()
    @IsOptional()
    icon?: string;

    @IsNumber()
    @IsOptional()
    order?: number;
}
