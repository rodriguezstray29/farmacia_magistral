import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateAssignmentDto {
  @IsInt()
  @Min(1)
  pedido_id: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  usuario_id?: number;

  @IsString()
  @IsOptional()
  @MaxLength(150)
  receptor_nombre?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  observaciones?: string;
}

export class AddEventDto {
  @IsInt()
  @Min(1)
  asignacion_id: number;

  @IsEnum(['ASIGNADO', 'EN_CAMINO', 'ENTREGADO', 'NO_ENTREGADO', 'CANCELADO'])
  estado: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  detalle?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  usuario_id?: number;
}
