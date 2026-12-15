import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('detalles_venta')
export class SaleDetail {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'venta_id', type: 'bigint', unsigned: true })
  venta_id: number;

  @Column({ name: 'producto_id', type: 'bigint', unsigned: true })
  producto_id: number;

  @Column({ name: 'lote_id', type: 'bigint', unsigned: true })
  lote_id: number;

  @Column({ type: 'int', unsigned: true })
  cantidad: number;

  @Column({ name: 'precio_unitario', type: 'decimal', precision: 12, scale: 2 })
  precio_unitario: string;

  @Column({ name: 'descuento_unitario', type: 'decimal', precision: 12, scale: 2, default: 0 })
  descuento_unitario: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  subtotal: string;
}