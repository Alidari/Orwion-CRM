import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
    @IsEmail({}, { message: 'Geçersiz e-posta adresi' })
    @IsNotEmpty({ message: 'E-posta alanı zorunludur' })
    email: string;

    @IsString()
    @IsNotEmpty({ message: 'Şifre alanı zorunludur' })
    @MinLength(6, { message: 'Şifre en az 6 karakter olmalıdır' })
    password: string;
}
