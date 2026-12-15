import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CreateNotificationDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  cliente_id?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  usuario_id?: number;

  @IsOptional()
  @IsEnum(['SISTEMA', 'EMAIL'])
  canal?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(150)
  titulo: string;

  @IsString()
  @MinLength(1)
  mensaje: string;

  @IsOptional()
  @IsEnum(['PENDIENTE', 'ENVIADA', 'LEIDA', 'FALLIDA'])
  estado?: string;
}
