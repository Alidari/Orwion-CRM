import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GuestLoginDto {
    @ApiProperty({ example: '101' })
    @IsNotEmpty()
    @IsString()
    roomNumber: string;

    @ApiProperty({ example: 'Kaya' })
    @IsNotEmpty()
    @IsString()
    lastName: string;
}
