import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('pagos')
export class Payment {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'venta_id', type: 'bigint', unsigned: true, nullable: true })
  venta_id: number | null;

  @Column({ name: 'pedido_id', type: 'bigint', unsigned: true, nullable: true })
  pedido_id: number | null;

  @Column({ type: 'enum', enum: ['EFECTIVO','TARJETA','TRANSFERENCIA','QR','OTRO'] })
  metodo: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  monto: string;

  @Column({ type: 'enum', enum: ['PENDIENTE','CONFIRMADO','RECHAZADO','REEMBOLSO_PARCIAL','REEMBOLSADO'], default: 'PENDIENTE' })
  estado: string;

  @Column({ name: 'referencia_externa', type: 'varchar', length: 150, nullable: true })
  referencia_externa: string | null;

  @Column({ name: 'fecha_pago', type: 'timestamp', nullable: true })
  fecha_pago: Date | null;

  @Column({ name: 'fecha_creacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion: Date;
}