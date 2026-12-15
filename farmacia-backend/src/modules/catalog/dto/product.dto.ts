import { IsBoolean, IsDecimal, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateProductDto {
  @IsNumber()
  categoria_id: number;

  @IsNumber()
  @IsOptional()
  proveedor_principal_id?: number;

  @IsString()
  codigo: string;

  @IsString()
  nombre: string;

  @IsString()
  @IsOptional()
  principio_activo?: string;

  @IsString()
  @IsOptional()
  codigo_barras?: string;

  @IsString()
  @IsOptional()
  laboratorio?: string;

  @IsString()
  @IsOptional()
  forma_farmaceutica?: string;

  @IsString()
  @IsOptional()
  registro_sanitario?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  stock_minimo?: number = 0;

  @IsString()
  @IsOptional()
  temperatura_almacenamiento?: string;

  @IsString()
  @IsOptional()
  descripcion?: string;

  @IsString()
  @IsOptional()
  presentacion?: string;

  @IsString()
  @IsOptional()
  concentracion?: string;

  @IsString()
  @IsOptional()
  unidad_medida?: string;

  @IsDecimal()
  precio_venta: string;

  @IsDecimal()
  @IsOptional()
  ultimo_costo?: string;

  @IsDecimal()
  @IsOptional()
  costo_promedio?: string;

  @IsBoolean()
  @IsOptional()
  requiere_receta?: boolean = false;

  @IsBoolean()
  @IsOptional()
  es_esencial?: boolean = false;

  @IsString()
  @IsOptional()
  imagen_url?: string;

  @IsBoolean()
  @IsOptional()
  activo?: boolean = true;
}

export class UpdateProductDto extends CreateProductDto {}