import { IsString, IsOptional, IsBoolean, IsArray } from 'class-validator';

export class CreateWhatsappTemplateDto {
    @IsString()
    name: string;

    @IsString()
    @IsOptional()
    category?: string;

    @IsString()
    @IsOptional()
    exampleValues?: string;

    @IsString()
    @IsOptional()
    variables?: string;
}

export class CreateWhatsappTemplateTranslationDto {
    @IsString()
    languageId: string;

    @IsString()
    content: string;
}

export class UpdateWhatsappTemplateDto {
    @IsString()
    @IsOptional()
    name?: string;

    @IsString()
    @IsOptional()
    category?: string;

    @IsString()
    @IsOptional()
    exampleValues?: string;

    @IsString()
    @IsOptional()
    variables?: string;
}

export class CreateWhatsappRuleDto {
    @IsString()
    templateId: string;

    @IsString()
    triggerEvent: string;

    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @IsString()
    @IsOptional()
    variableMapping?: string;
}

export class UpdateWhatsappRuleDto {
    @IsString()
    @IsOptional()
    templateId?: string;

    @IsString()
    @IsOptional()
    triggerEvent?: string;

    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @IsString()
    @IsOptional()
    variableMapping?: string;
}

export class TranslateTemplateDto {
    @IsString()
    content: string;

    @IsString()
    targetLanguage: string;
}

export class BulkTranslateTemplateDto {
    @IsArray()
    @IsString({ each: true })
    languageIds: string[];
}
