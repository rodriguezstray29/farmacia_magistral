import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('detalles_compra')
export class PurchaseDetail {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'compra_id', type: 'bigint', unsigned: true })
  compra_id: number;

  @Column({ name: 'producto_id', type: 'bigint', unsigned: true })
  producto_id: number;

  @Column({ type: 'int', unsigned: true })
  cantidad: number;

  @Column({ name: 'costo_unitario', type: 'decimal', precision: 12, scale: 2 })
  costo_unitario: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  subtotal: string;
}