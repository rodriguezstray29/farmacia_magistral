import { IsInt, IsOptional, Min } from 'class-validator';

export class AddToCartDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  cliente_id?: number;

  @IsInt()
  @Min(1)
  sucursal_id: number;

  @IsInt()
  @Min(1)
  producto_id: number;

  @IsInt()
  @Min(1)
  cantidad: number;
}

export class UpdateCartQtyDto {
  @IsInt()
  @Min(1)
  cantidad: number;
}
