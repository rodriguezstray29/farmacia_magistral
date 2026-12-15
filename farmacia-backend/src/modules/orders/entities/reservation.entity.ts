import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('reservas_inventario')
export class Reservation {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'pedido_id', type: 'bigint', unsigned: true })
  pedido_id: number;

  @Column({ name: 'detalle_pedido_id', type: 'bigint', unsigned: true })
  detalle_pedido_id: number;

  @Column({ name: 'lote_id', type: 'bigint', unsigned: true })
  lote_id: number;

  @Column({ type: 'int', unsigned: true })
  cantidad: number;

  @Column({ type: 'enum', enum: ['ACTIVA','CONSUMIDA','LIBERADA','VENCIDA'], default: 'ACTIVA' })
  estado: string;

  @Column({ name: 'fecha_reserva', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_reserva: Date;

  @Column({ name: 'fecha_expiracion', type: 'timestamp', nullable: true })
  fecha_expiracion: Date | null;
}