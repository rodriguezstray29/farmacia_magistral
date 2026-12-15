import { Column, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('productos')
export class Product {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'categoria_id', type: 'bigint', unsigned: true })
  categoria_id: number;

  @Column({ name: 'proveedor_principal_id', type: 'bigint', unsigned: true, nullable: true })
  proveedor_principal_id: number | null;

  @Column({ type: 'varchar', length: 60, unique: true })
  codigo: string;

  @Column({ type: 'varchar', length: 180 })
  nombre: string;

  @Column({ type: 'varchar', length: 180, nullable: true })
  principio_activo: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true, unique: true })
  codigo_barras: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  laboratorio: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  forma_farmaceutica: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  registro_sanitario: string | null;

  @Column({ name: 'stock_minimo', type: 'int', unsigned: true, default: 0 })
  stock_minimo: number;

  @Column({ name: 'temperatura_almacenamiento', type: 'varchar', length: 120, nullable: true })
  temperatura_almacenamiento: string | null;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  presentacion: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  concentracion: string | null;

  @Column({ name: 'unidad_medida', type: 'varchar', length: 40, nullable: true })
  unidad_medida: string | null;

  @Column({ name: 'precio_venta', type: 'decimal', precision: 12, scale: 2 })
  precio_venta: string;

  @Column({ name: 'ultimo_costo', type: 'decimal', precision: 12, scale: 2, nullable: true })
  ultimo_costo: string | null;

  @Column({ name: 'costo_promedio', type: 'decimal', precision: 12, scale: 2, nullable: true })
  costo_promedio: string | null;

  @Column({ name: 'requiere_receta', type: 'boolean', default: false })
  requiere_receta: boolean;

  @Column({ name: 'es_esencial', type: 'boolean', default: false })
  es_esencial: boolean;

  @Column({ name: 'imagen_url', type: 'varchar', length: 500, nullable: true })
  imagen_url: string | null;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @Column({ name: 'fecha_creacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_actualizacion: Date;
}