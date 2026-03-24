import { IsOptional, IsString, IsEmail } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateCompanyDto {
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    name?: string;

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

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    logoUrl?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    activeModules?: string;
}
