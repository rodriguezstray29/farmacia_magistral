import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('detalles_pedido')
export class OrderDetail {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'pedido_id', type: 'bigint', unsigned: true })
  pedido_id: number;

  @Column({ name: 'producto_id', type: 'bigint', unsigned: true })
  producto_id: number;

  @Column({ type: 'int', unsigned: true })
  cantidad: number;

  @Column({ name: 'precio_unitario', type: 'decimal', precision: 12, scale: 2 })
  precio_unitario: string;

  @Column({ name: 'descuento_unitario', type: 'decimal', precision: 12, scale: 2, default: 0 })
  descuento_unitario: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  subtotal: string;
}