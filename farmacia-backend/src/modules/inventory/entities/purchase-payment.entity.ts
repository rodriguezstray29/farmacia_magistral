import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('pagos_compra')
export class PurchasePayment {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'compra_id', type: 'bigint', unsigned: true })
  compra_id: number;

  @Column({ name: 'proveedor_id', type: 'bigint', unsigned: true })
  proveedor_id: number;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuario_id: number | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  monto: string;

  @Column({ type: 'enum', enum: ['EFECTIVO', 'TRANSFERENCIA', 'QR', 'TARJETA', 'OTRO'], default: 'EFECTIVO' })
  metodo: string;

  @Column({ name: 'fecha_pago', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_pago: Date;

  @Column({ type: 'varchar', length: 120, nullable: true })
  referencia: string | null;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;

  @Column({ type: 'enum', enum: ['PENDIENTE', 'CONFIRMADO', 'ANULADO'], default: 'PENDIENTE' })
  estado: string;

  @Column({ name: 'fecha_creacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion: Date;
}
