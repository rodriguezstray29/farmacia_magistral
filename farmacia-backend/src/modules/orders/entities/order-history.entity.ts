import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('historial_estados_pedido')
export class OrderHistory {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'pedido_id', type: 'bigint', unsigned: true })
  pedido_id: number;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuario_id: number | null;

  @Column({ name: 'estado_anterior', type: 'varchar', length: 40, nullable: true })
  estado_anterior: string | null;

  @Column({ name: 'estado_nuevo', type: 'varchar', length: 40 })
  estado_nuevo: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  comentario: string | null;

  @Column({ name: 'fecha_cambio', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_cambio: Date;
}