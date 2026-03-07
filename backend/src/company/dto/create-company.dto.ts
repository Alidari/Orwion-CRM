import { IsString, IsNotEmpty, IsOptional, IsEmail } from 'class-validator';

export class CreateCompanyDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsOptional()
    address?: string;

    @IsString()
    @IsOptional()
    phone?: string;

    @IsEmail()
    @IsOptional()
    email?: string;

    @IsString()
    @IsOptional()
    taxNumber?: string;

    @IsString()
    @IsOptional()
    contactPerson?: string;
}
