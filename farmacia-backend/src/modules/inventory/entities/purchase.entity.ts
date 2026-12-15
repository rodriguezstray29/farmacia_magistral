import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('compras')
export class Purchase {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'sucursal_id', type: 'bigint', unsigned: true })
  sucursal_id: number;

  @Column({ name: 'proveedor_id', type: 'bigint', unsigned: true })
  proveedor_id: number;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true })
  usuario_id: number;

  @Column({ name: 'numero_documento', type: 'varchar', length: 80, nullable: true })
  numero_documento: string | null;

  @Column({ name: 'fecha_compra', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_compra: Date;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  subtotal: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  descuento: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  total: string;

  @Column({ type: 'enum', enum: ['REGISTRADA', 'ANULADA'], default: 'REGISTRADA' })
  estado: string;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;
}