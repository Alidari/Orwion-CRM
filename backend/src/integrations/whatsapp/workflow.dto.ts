import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsArray, ValidateNested, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateWorkflowStepDto {
    @ApiProperty({ example: 0 })
    @IsInt()
    @Min(0)
    stepOrder: number;

    @ApiProperty({ example: 'send_template', enum: ['condition', 'delay', 'send_template', 'send_notification'] })
    @IsString()
    @IsNotEmpty()
    type: string;

    @ApiProperty({ description: 'JSON config for step', example: '{"templateId": "xxx", "variableMapping": {}}' })
    @IsString()
    @IsNotEmpty()
    config: string;
}

export class CreateWorkflowDto {
    @ApiProperty({ example: 'Hoş Geldin Mesajı' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiPropertyOptional({ example: 'Yeni misafir check-in sonrası hoş geldin mesajı' })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ example: 'GUEST_CREATED', enum: ['GUEST_CREATED', 'RESERVATION_CREATED', 'REQUEST_CREATED', 'REQUEST_RESOLVED', 'GUEST_CHECKOUT'] })
    @IsString()
    @IsNotEmpty()
    triggerEvent: string;

    @ApiPropertyOptional({ default: true })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @ApiPropertyOptional({ description: 'System default if true (SuperAdmin only)', default: false })
    @IsBoolean()
    @IsOptional()
    isDefault?: boolean;

    @ApiPropertyOptional({ description: 'Target companyId. Null = system default.' })
    @IsString()
    @IsOptional()
    companyId?: string;

    @ApiProperty({ type: [CreateWorkflowStepDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateWorkflowStepDto)
    steps: CreateWorkflowStepDto[];
}

export class UpdateWorkflowDto {
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    name?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    description?: string;

    @ApiPropertyOptional()
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    triggerEvent?: string;

    @ApiPropertyOptional()
    @IsBoolean()
    @IsOptional()
    isDefault?: boolean;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    companyId?: string;

    @ApiPropertyOptional({ type: [CreateWorkflowStepDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateWorkflowStepDto)
    @IsOptional()
    steps?: CreateWorkflowStepDto[];
}

export class TestWorkflowDto {
    @ApiProperty({ description: 'Mock data for testing', example: { guestName: 'Ali Veli', roomNumber: '101', hotelName: 'Grand Hotel' } })
    @IsNotEmpty()
    mockData: Record<string, any>;

    @ApiPropertyOptional({ description: 'Phone for real test message (if omitted, dry-run only)' })
    @IsString()
    @IsOptional()
    testPhone?: string;
}
