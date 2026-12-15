import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('lotes_inventario')
export class Batch {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'detalle_compra_id', type: 'bigint', unsigned: true, nullable: true })
  detalle_compra_id: number | null;

  @Column({ name: 'sucursal_id', type: 'bigint', unsigned: true })
  sucursal_id: number;

  @Column({ name: 'producto_id', type: 'bigint', unsigned: true })
  producto_id: number;

  @Column({ name: 'numero_lote', type: 'varchar', length: 100 })
  numero_lote: string;

  @Column({ name: 'fecha_fabricacion', type: 'date', nullable: true })
  fecha_fabricacion: Date | null;

  @Column({ name: 'fecha_vencimiento', type: 'date' })
  fecha_vencimiento: Date;

  @Column({ name: 'cantidad_inicial', type: 'int', unsigned: true })
  cantidad_inicial: number;

  @Column({ name: 'cantidad_actual', type: 'int', unsigned: true })
  cantidad_actual: number;

  @Column({ name: 'costo_unitario', type: 'decimal', precision: 12, scale: 2 })
  costo_unitario: string;

  @Column({ type: 'enum', enum: ['DISPONIBLE', 'AGOTADO', 'VENCIDO', 'BLOQUEADO'], default: 'DISPONIBLE' })
  estado: string;

  @Column({ name: 'fecha_creacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion: Date;
}