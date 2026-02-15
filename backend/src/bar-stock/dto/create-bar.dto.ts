import { IsString, IsOptional } from 'class-validator';

export class CreateBarDto {
    @IsString()
    name: string;

    @IsString()
    @IsOptional()
    location?: string;
}
