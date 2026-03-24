import { IsString, IsNotEmpty, IsOptional, IsEmail, IsArray, ValidateNested, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class DepartmentInput {
    @ApiProperty({ example: 'Ön Büro' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiPropertyOptional({ example: 'Hotel' })
    @IsString()
    @IsOptional()
    icon?: string;

    @ApiPropertyOptional({ example: 'bg-green-500' })
    @IsString()
    @IsOptional()
    color?: string;
}

class BarInput {
    @ApiProperty({ example: 'Lobby Bar' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiPropertyOptional({ example: 'Coffee' })
    @IsString()
    @IsOptional()
    icon?: string;
}

export class CreateCompanyDto {
    @ApiProperty({ description: 'Otel / Şirket adı', example: 'Grand Hotel' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    address?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    phone?: string;

    @ApiPropertyOptional()
    @IsEmail()
    @IsOptional()
    email?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    taxNumber?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    contactPerson?: string;

    @ApiPropertyOptional({ description: 'Logo URL' })
    @IsString()
    @IsOptional()
    logoUrl?: string;

    @ApiPropertyOptional({ description: 'JSON string of active module IDs' })
    @IsString()
    @IsOptional()
    activeModules?: string;

    @ApiPropertyOptional({ description: 'Custom departments (if empty, defaults are used)', type: [DepartmentInput] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => DepartmentInput)
    @IsOptional()
    departments?: DepartmentInput[];

    @ApiPropertyOptional({ description: 'Custom bars (if empty, defaults are used)', type: [BarInput] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BarInput)
    @IsOptional()
    bars?: BarInput[];
}
