import { IsInt, IsObject, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CreateAuditLogDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  usuario_id?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  cliente_id?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  sucursal_id?: number;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  accion: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  modulo: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  entidad?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  entidad_id?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @IsOptional()
  @IsObject()
  valores_anteriores?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  valores_nuevos?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @MaxLength(45)
  direccion_ip?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  agente_usuario?: string;
}
