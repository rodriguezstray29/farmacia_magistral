import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('eventos_entrega')
export class DeliveryEvent {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'asignacion_id', type: 'bigint', unsigned: true })
  asignacion_id: number;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuario_id: number | null;

  @Column({ type: 'varchar', length: 40 })
  estado: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  detalle: string | null;

  @Column({ name: 'fecha_evento', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_evento: Date;
}