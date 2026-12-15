import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('transacciones_puntos')
export class PointsTransaction {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'cliente_id', type: 'bigint', unsigned: true })
  cliente_id: number;

  @Column({ name: 'venta_id', type: 'bigint', unsigned: true, nullable: true })
  venta_id: number | null;

  @Column({ type: 'enum', enum: ['ACUMULACION','CANJE','AJUSTE','REVERSA'] })
  tipo: string;

  @Column({ type: 'int' })
  puntos: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  @Column({ name: 'fecha_movimiento', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_movimiento: Date;

  @Column({ name: 'vence_at', type: 'timestamp', nullable: true })
  vence_at: Date | null;

  @Column({ name: 'referencia_tipo', type: 'varchar', length: 40, nullable: true })
  referencia_tipo: string | null;

  @Column({ name: 'referencia_id', type: 'bigint', unsigned: true, nullable: true })
  referencia_id: number | null;
}