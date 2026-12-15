import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('codigos_promocion')
export class PromoCode {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'promocion_id', type: 'bigint', unsigned: true })
  promocion_id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  codigo: string;

  @Column({ name: 'limite_usos', type: 'int', unsigned: true, nullable: true })
  limite_usos: number | null;

  @Column({ name: 'usos_actuales', type: 'int', unsigned: true, default: 0 })
  usos_actuales: number;

  @Column({ name: 'fecha_inicio', type: 'timestamp' })
  fecha_inicio: Date;

  @Column({ name: 'fecha_fin', type: 'timestamp' })
  fecha_fin: Date;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}