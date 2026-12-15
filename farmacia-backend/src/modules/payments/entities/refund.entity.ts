import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('reembolsos')
export class Refund {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'pago_id', type: 'bigint', unsigned: true })
  pago_id: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  monto: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  motivo: string | null;

  @Column({ type: 'enum', enum: ['PENDIENTE','CONFIRMADO','RECHAZADO'], default: 'PENDIENTE' })
  estado: string;

  @Column({ name: 'referencia_externa', type: 'varchar', length: 180, nullable: true })
  referencia_externa: string | null;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuario_id: number | null;

  @Column({ name: 'fecha_solicitud', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_solicitud: Date;

  @Column({ name: 'fecha_resolucion', type: 'timestamp', nullable: true })
  fecha_resolucion: Date | null;
}