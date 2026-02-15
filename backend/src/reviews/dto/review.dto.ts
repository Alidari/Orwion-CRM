import { IsString, IsOptional, IsInt, Min, Max, IsUrl } from 'class-validator';

export class CreateReviewDto {
    @IsString()
    @IsOptional()
    platform?: string = 'manual';

    @IsString()
    @IsOptional()
    guestName?: string;

    @IsInt()
    @Min(1)
    @Max(5)
    @IsOptional()
    rating?: number = 5;

    @IsString()
    @IsOptional()
    title?: string;

    @IsString()
    content: string;

    @IsString()
    date: string;

    @IsString()
    @IsOptional()
    relativeTime?: string;

    @IsString()
    @IsOptional()
    profilePhoto?: string;

    @IsString()
    @IsOptional()
    response?: string;

    @IsUrl()
    @IsOptional()
    url?: string;
}

export class UpdateReviewDto {
    @IsString()
    @IsOptional()
    response?: string;
}
