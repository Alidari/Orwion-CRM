import { IsString, IsOptional, IsBoolean, IsArray, ValidateNested, IsInt, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

class SurveyOptionDto {
    @IsString()
    text: string;
}

class SurveyQuestionDto {
    @IsString()
    text: string;

    @IsString()
    @IsEnum(['rating', 'text', 'single_choice', 'multiple_choice'])
    type: string;

    @IsInt()
    @IsOptional()
    order?: number;

    @IsArray()
    @IsOptional()
    @ValidateNested({ each: true })
    @Type(() => SurveyOptionDto)
    options?: SurveyOptionDto[];
}

export class CreateSurveyDto {
    @IsString()
    title: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => SurveyQuestionDto)
    questions: SurveyQuestionDto[];
}
