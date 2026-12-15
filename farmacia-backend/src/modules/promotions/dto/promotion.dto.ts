import { IsBoolean, IsDecimal, IsEnum, IsInt, IsNumber, IsOptional, IsPositive, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CreatePromotionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  nombre: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  descripcion?: string;

  @IsEnum(['PORCENTAJE', 'MONTO_FIJO', 'PRECIO_ESPECIAL', 'PUNTOS_EXTRA'])
  tipo: string;

  @IsEnum(['TODOS', 'PRODUCTOS_ESPECIFICOS'])
  @IsOptional()
  aplica_a?: string = 'TODOS';

  @IsDecimal()
  valor: string;

  @IsString()
  fecha_inicio: string;

  @IsString()
  fecha_fin: string;

  @IsDecimal()
  @IsOptional()
  compra_minima?: string = '0';

  @IsBoolean()
  @IsOptional()
  aplica_esenciales?: boolean = false;

  @IsInt()
  @Min(1)
  @IsOptional()
  uso_maximo?: number;

  @IsBoolean()
  @IsOptional()
  activo?: boolean = true;
}

export class UpdatePromotionDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @IsOptional()
  @IsEnum(['PORCENTAJE', 'MONTO_FIJO', 'PRECIO_ESPECIAL', 'PUNTOS_EXTRA'])
  tipo?: string;

  @IsOptional()
  @IsEnum(['TODOS', 'PRODUCTOS_ESPECIFICOS'])
  aplica_a?: string;

  @IsOptional()
  @IsDecimal()
  valor?: string;

  @IsOptional()
  @IsString()
  fecha_inicio?: string;

  @IsOptional()
  @IsString()
  fecha_fin?: string;

  @IsOptional()
  @IsDecimal()
  compra_minima?: string;

  @IsOptional()
  @IsBoolean()
  aplica_esenciales?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  uso_maximo?: number;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class CreatePromoCodeDto {
  @IsInt()
  @Min(1)
  promocion_id: number;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  codigo: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  limite_usos?: number;

  @IsString()
  fecha_inicio: string;

  @IsString()
  fecha_fin: string;

  @IsBoolean()
  @IsOptional()
  activo?: boolean = true;
}

export class UsePromoCodeDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  codigo: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  cliente_id?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  pedido_id?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  venta_id?: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  descuento: number;
}


export class CreditPointsDto {
  @IsInt()
  @Min(1)
  cliente_id: number;

  @IsInt()
  @Min(1)
  venta_id: number;

  @IsInt()
  @IsPositive()
  puntos: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  descripcion?: string;
}


export class RedeemPointsDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  cliente_id?: number;

  @IsInt()
  @Min(1)
  puntos: number;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  descripcion?: string;
}
