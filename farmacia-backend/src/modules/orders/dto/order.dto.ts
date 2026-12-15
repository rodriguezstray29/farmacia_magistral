import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateOrderDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  cliente_id?: number;

  @IsInt()
  @Min(1)
  sucursal_id: number;

  @IsEnum(['DELIVERY', 'RETIRO_SUCURSAL'])
  tipo_entrega: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  direccion_id?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  zona_delivery_id?: number;

  @IsEnum(['AL_PEDIR', 'AL_RETIRAR', 'AL_RECIBIR'])
  @IsOptional()
  momento_pago?: string = 'AL_PEDIR';

  @IsString()
  @IsOptional()
  @MaxLength(500)
  observaciones?: string;

  @IsString()
  @IsOptional()
  @MaxLength(150)
  entrega_nombre?: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  entrega_telefono?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  entrega_direccion?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  entrega_referencia?: string;
}

export class UpdateOrderStateDto {
  @IsEnum(['PENDIENTE', 'RESERVADO', 'CONFIRMADO', 'EN_PREPARACION', 'LISTO_PARA_RETIRO', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO', 'VENCIDO'])
  estado_nuevo: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  comentario?: string;
}
