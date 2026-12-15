import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('eventos_pago')
export class PaymentEvent {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'pago_id', type: 'bigint', unsigned: true })
  pago_id: number;

  @Column({ type: 'enum', enum: ['CREADO','PENDIENTE','CONFIRMADO','RECHAZADO','REEMBOLSO_SOLICITADO','REEMBOLSO_PARCIAL','REEMBOLSADO','ERROR'] })
  tipo: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  monto: string | null;

  @Column({ name: 'referencia_externa', type: 'varchar', length: 180, nullable: true })
  referencia_externa: string | null;

  @Column({ name: 'respuesta_proveedor', type: 'json', nullable: true })
  respuesta_proveedor: any;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuario_id: number | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  detalle: string | null;

  @Column({ name: 'fecha_evento', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_evento: Date;
}