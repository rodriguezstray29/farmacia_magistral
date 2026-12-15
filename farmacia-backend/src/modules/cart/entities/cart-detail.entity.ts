import { Column, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('detalles_carrito')
export class CartDetail {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'carrito_id', type: 'bigint', unsigned: true })
  carrito_id: number;

  @Column({ name: 'producto_id', type: 'bigint', unsigned: true })
  producto_id: number;

  @Column({ type: 'int', unsigned: true })
  cantidad: number;

  @Column({ name: 'fecha_creacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_actualizacion: Date;
}