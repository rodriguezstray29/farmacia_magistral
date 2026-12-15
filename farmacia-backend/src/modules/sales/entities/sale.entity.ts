import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('ventas')
export class Sale {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'pedido_id', type: 'bigint', unsigned: true, nullable: true, unique: true })
  pedido_id: number | null;

  @Column({ name: 'cliente_id', type: 'bigint', unsigned: true })
  cliente_id: number;

  @Column({ name: 'sucursal_id', type: 'bigint', unsigned: true })
  sucursal_id: number;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuario_id: number | null;

  @Column({ type: 'enum', enum: ['MOSTRADOR','PEDIDO_WEB','OTRO'], default: 'MOSTRADOR' })
  origen: string;

  @Column({ name: 'fecha_venta', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_venta: Date;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  subtotal: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  descuento: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total: string;

  @Column({ type: 'enum', enum: ['COMPLETADA','ANULADA','DEVUELTA'], default: 'COMPLETADA' })
  estado: string;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;
}