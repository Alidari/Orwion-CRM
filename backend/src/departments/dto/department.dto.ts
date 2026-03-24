import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt } from 'class-validator';

export class CreateDepartmentDto {
    @ApiProperty({ description: 'Departman adı', example: 'Ön Büro' })
    @IsString()
    name: string;

    @ApiPropertyOptional({ description: 'URL-safe slug (boş ise name\'den üretilir)', example: 'on-buro' })
    @IsOptional()
    @IsString()
    slug?: string;

    @ApiPropertyOptional({ description: 'Lucide icon adı', example: 'Hotel' })
    @IsOptional()
    @IsString()
    icon?: string;

    @ApiPropertyOptional({ description: 'Tailwind renk class', example: 'bg-green-500' })
    @IsOptional()
    @IsString()
    color?: string;

    @ApiPropertyOptional({ description: 'Sıralama', example: 0 })
    @IsOptional()
    @IsInt()
    order?: number;
}

export class UpdateDepartmentDto {
    @ApiPropertyOptional() @IsOptional() @IsString() name?: string;
    @ApiPropertyOptional() @IsOptional() @IsString() slug?: string;
    @ApiPropertyOptional() @IsOptional() @IsString() icon?: string;
    @ApiPropertyOptional() @IsOptional() @IsString() color?: string;
    @ApiPropertyOptional() @IsOptional() @IsInt() order?: number;
    @ApiPropertyOptional() @IsOptional() isActive?: boolean;
}

export class ReorderDepartmentsDto {
    @ApiProperty({ description: 'Sıralı departman ID listesi', type: [String] })
    ids: string[];
}
