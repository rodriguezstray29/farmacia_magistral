import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('promociones')
export class Promotion {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 150 })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'enum', enum: ['PORCENTAJE','MONTO_FIJO','PRECIO_ESPECIAL','PUNTOS_EXTRA'] })
  tipo: string;

  @Column({ name: 'aplica_a', type: 'enum', enum: ['TODOS','PRODUCTOS_ESPECIFICOS'], default: 'TODOS' })
  aplica_a: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  valor: string;

  @Column({ name: 'fecha_inicio', type: 'timestamp' })
  fecha_inicio: Date;

  @Column({ name: 'fecha_fin', type: 'timestamp' })
  fecha_fin: Date;

  @Column({ name: 'compra_minima', type: 'decimal', precision: 12, scale: 2, default: 0 })
  compra_minima: string;

  @Column({ name: 'aplica_esenciales', type: 'boolean', default: false })
  aplica_esenciales: boolean;

  @Column({ name: 'uso_maximo', type: 'int', unsigned: true, nullable: true })
  uso_maximo: number | null;

  @Column({ name: 'usos_actuales', type: 'int', unsigned: true, default: 0 })
  usos_actuales: number;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}