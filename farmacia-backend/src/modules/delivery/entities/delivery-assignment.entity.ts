import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('asignaciones_entrega')
export class DeliveryAssignment {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'pedido_id', type: 'bigint', unsigned: true })
  pedido_id: number;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuario_id: number | null;

  @Column({ type: 'enum', enum: ['ASIGNADO','EN_CAMINO','ENTREGADO','NO_ENTREGADO','CANCELADO'], default: 'ASIGNADO' })
  estado: string;

  @Column({ name: 'fecha_asignacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_asignacion: Date;

  @Column({ name: 'fecha_entrega', type: 'timestamp', nullable: true })
  fecha_entrega: Date | null;

  @Column({ name: 'receptor_nombre', type: 'varchar', length: 150, nullable: true })
  receptor_nombre: string | null;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;
}