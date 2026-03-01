import { IsString, IsOptional, IsInt, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class ResponseItemDto {
    @IsString()
    questionId: string;

    @IsInt()
    @IsOptional()
    rating?: number;

    @IsString()
    @IsOptional()
    textAnswer?: string;
}

export class SubmitResponseDto {
    @IsString()
    surveyId: string;

    @IsString()
    @IsOptional()
    guestId?: string;

    @IsString()
    @IsOptional()
    roomNumber?: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ResponseItemDto)
    responses: ResponseItemDto[];
}
