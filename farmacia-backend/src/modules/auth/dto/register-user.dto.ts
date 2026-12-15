import { IsBoolean, IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { IsPasswordStrong } from '../../../common/validators/password-strength.validator.js';

export class RegisterUserDto {
  @IsString()
  nombre_completo: string;

  @IsString()
  nombre_usuario: string;

  @IsEmail()
  @IsOptional()
  correo_electronico?: string;

  @IsString()
  @MinLength(8)
  @IsPasswordStrong()
  password: string;

  @IsString()
  @IsOptional()
  telefono?: string;

  @IsBoolean()
  @IsOptional()
  activo?: boolean = true;
}
