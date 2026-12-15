import { Column, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('carritos')
export class Cart {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'cliente_id', type: 'bigint', unsigned: true })
  cliente_id: number;

  @Column({ name: 'sucursal_id', type: 'bigint', unsigned: true })
  sucursal_id: number;

  @Column({ type: 'enum', enum: ['ACTIVO', 'CONVERTIDO', 'ABANDONADO'], default: 'ACTIVO' })
  estado: string;

  @Column({ name: 'fecha_creacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_actualizacion: Date;
}