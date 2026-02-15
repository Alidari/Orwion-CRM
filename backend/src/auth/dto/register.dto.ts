import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
    @IsEmail({}, { message: 'Geçersiz e-posta adresi' })
    @IsNotEmpty({ message: 'E-posta alanı zorunludur' })
    email: string;

    @IsString()
    @IsNotEmpty({ message: 'Şifre alanı zorunludur' })
    @MinLength(6, { message: 'Şifre en az 6 karakter olmalıdır' })
    password: string;

    @IsString()
    @IsNotEmpty({ message: 'İsim alanı zorunludur' })
    name: string;

    @IsString()
    @IsOptional()
    role?: string;

    @IsString()
    @IsOptional()
    companyId?: string;

    @IsString()
    @IsOptional()
    phone?: string;
}
