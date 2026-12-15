import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { IsPasswordStrong } from '../../../common/validators/password-strength.validator.js';

export class RegisterCustomerDto {
  @IsString()
  ci: string;

  @IsString()
  nombre_completo: string;

  @IsString()
  telefono: string;

  @IsEmail()
  @IsOptional()
  correo_electronico?: string;

  @IsString()
  @MinLength(8)
  @IsPasswordStrong()
  password: string;

  @IsBoolean()
  @IsOptional()
  acepta_notificaciones?: boolean = true;

  @IsString()
  @IsNotEmpty()
  captchaId: string;

  @IsString()
  @IsNotEmpty()
  captchaAnswer: string;
}
