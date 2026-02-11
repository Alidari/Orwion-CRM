import { IsString, IsNotEmpty, IsOptional, IsUUID, IsNumber, Min, IsDateString } from 'class-validator';

export class CreateAssetDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    serialNumber: string;

    @IsString()
    @IsNotEmpty()
    category: string;

    @IsString()
    @IsNotEmpty()
    @IsUUID()
    companyId: string;

    @IsDateString()
    @IsNotEmpty()
    installationDate: string;

    @IsNumber()
    @IsOptional()
    @Min(0)
    warrantyMonths?: number;

    @IsString()
    @IsOptional()
    description?: string;

    @IsString()
    @IsOptional()
    barcode?: string;
}
