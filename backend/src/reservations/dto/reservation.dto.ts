import { IsString, IsOptional, IsInt, Min } from 'class-validator';

export class CreateReservationDto {
    @IsString()
    guestName: string;

    @IsString()
    roomNumber: string;

    @IsString()
    @IsOptional()
    phone?: string;

    @IsString()
    @IsOptional()
    restaurant?: string = 'main';

    @IsString()
    date: string;

    @IsString()
    time: string;

    @IsInt()
    @Min(1)
    @IsOptional()
    guestsCount?: number = 2;

    @IsString()
    @IsOptional()
    notes?: string;

    @IsString()
    @IsOptional()
    status?: string = 'pending';
}

export class UpdateReservationDto {
    @IsString()
    @IsOptional()
    guestName?: string;

    @IsString()
    @IsOptional()
    roomNumber?: string;

    @IsString()
    @IsOptional()
    phone?: string;

    @IsString()
    @IsOptional()
    restaurant?: string;

    @IsString()
    @IsOptional()
    date?: string;

    @IsString()
    @IsOptional()
    time?: string;

    @IsInt()
    @Min(1)
    @IsOptional()
    guestsCount?: number;

    @IsString()
    @IsOptional()
    notes?: string;

    @IsString()
    @IsOptional()
    status?: string;
}
