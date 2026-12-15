import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  nombre_completo?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  correo_electronico?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string;
}
