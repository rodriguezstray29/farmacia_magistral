import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateCustomerAdminDto {
  @IsString()
  @MinLength(5)
  @MaxLength(30)
  ci: string;

  @IsString()
  @MinLength(2)
  @MaxLength(150)
  nombre_completo: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  correo_electronico?: string;

  @IsString()
  @MinLength(6)
  @MaxLength(30)
  telefono: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @IsOptional()
  @IsBoolean()
  acepta_notificaciones?: boolean;
}

export class UpdateCustomerAdminDto {
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(30)
  ci?: string;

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
  @MinLength(6)
  @MaxLength(30)
  telefono?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @IsOptional()
  @IsBoolean()
  acepta_notificaciones?: boolean;
}
