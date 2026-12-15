import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsPositive, IsString, MaxLength, Min } from 'class-validator';

export class CreatePaymentDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  venta_id?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  pedido_id?: number;

  @IsEnum(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'QR', 'OTRO'])
  metodo: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  monto: number;

  @IsOptional()
  @IsEnum(['PENDIENTE', 'CONFIRMADO', 'RECHAZADO'])
  estado?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  referencia_externa?: string;

  @IsOptional()
  @IsDateString()
  fecha_pago?: string;
}

export class UpdatePaymentStateDto {
  @IsEnum(['PENDIENTE', 'CONFIRMADO', 'RECHAZADO', 'REEMBOLSO_PARCIAL', 'REEMBOLSADO'])
  estado: string;
}

export class CreateRefundDto {
  @IsInt()
  @Min(1)
  pago_id: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  monto: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  motivo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  referencia_externa?: string;
}
