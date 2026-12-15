import { IsArray, IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class PurchaseDetailDto {
  @IsInt()
  @Min(1)
  producto_id: number;

  @IsInt()
  @Min(1)
  cantidad: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costo_unitario: number;

  @IsString()
  @MaxLength(80)
  numero_lote: string;

  @IsOptional()
  @IsDateString()
  fecha_fabricacion?: string;

  @IsDateString()
  fecha_vencimiento: string;

  // Opcional: si se envía, actualiza el precio de venta del producto (respeta módulo de productos).
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_venta?: number;
}

export class CreatePurchaseDto {
  @IsInt()
  @Min(1)
  sucursal_id: number;

  @IsInt()
  @Min(1)
  proveedor_id: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  usuario_id?: number;

  @IsString()
  @IsOptional()
  @MaxLength(60)
  numero_documento?: string;

  @IsOptional()
  @IsDateString()
  fecha_compra?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PurchaseDetailDto)
  detalles: PurchaseDetailDto[];

  @IsString()
  @IsOptional()
  @MaxLength(500)
  observaciones?: string;
}

export class OpeningInventoryItemDto {
  @IsInt()
  @Min(1)
  producto_id: number;

  @IsInt()
  @Min(1)
  cantidad: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costo_unitario?: number;

  @IsString()
  @MaxLength(80)
  numero_lote: string;

  @IsOptional()
  @IsDateString()
  fecha_fabricacion?: string;

  @IsDateString()
  fecha_vencimiento: string;
}

export class CreateOpeningInventoryDto {
  @IsInt()
  @Min(1)
  sucursal_id: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  usuario_id?: number;

  @IsString()
  @MaxLength(255)
  motivo: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OpeningInventoryItemDto)
  items: OpeningInventoryItemDto[];
}

export class CreatePurchasePaymentDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  monto: number;

  @IsString()
  @IsEnum(['EFECTIVO', 'TRANSFERENCIA', 'QR', 'TARJETA', 'OTRO'])
  metodo: 'EFECTIVO' | 'TRANSFERENCIA' | 'QR' | 'TARJETA' | 'OTRO';

  @IsOptional()
  @IsDateString()
  fecha_pago?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  referencia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  usuario_id?: number;
}

export class AdjustStockDto {
  @IsInt()
  @Min(1)
  sucursal_id: number;

  @IsInt()
  @Min(1)
  producto_id: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  lote_id?: number;

  @IsInt()
  @Min(1)
  cantidad: number;

  @IsEnum(['AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO'])
  tipo: 'AJUSTE_POSITIVO' | 'AJUSTE_NEGATIVO';

  @IsString()
  @IsOptional()
  @MaxLength(255)
  motivo?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  usuario_id?: number;
}
