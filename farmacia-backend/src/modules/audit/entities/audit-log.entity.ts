import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('registros_auditoria')
export class AuditLog {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuario_id: number | null;

  @Column({ name: 'cliente_id', type: 'bigint', unsigned: true, nullable: true })
  cliente_id: number | null;

  @Column({ name: 'sucursal_id', type: 'bigint', unsigned: true, nullable: true })
  sucursal_id: number | null;

  @Column({ type: 'varchar', length: 80 })
  accion: string;

  @Column({ type: 'varchar', length: 80 })
  modulo: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  entidad: string | null;

  @Column({ name: 'entidad_id', type: 'bigint', unsigned: true, nullable: true })
  entidad_id: number | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  descripcion: string | null;

  @Column({ name: 'valores_anteriores', type: 'json', nullable: true })
  valores_anteriores: any;

  @Column({ name: 'valores_nuevos', type: 'json', nullable: true })
  valores_nuevos: any;

  @Column({ name: 'direccion_ip', type: 'varchar', length: 45, nullable: true })
  direccion_ip: string | null;

  @Column({ name: 'agente_usuario', type: 'varchar', length: 500, nullable: true })
  agente_usuario: string | null;

  @Column({ name: 'fecha_evento', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_evento: Date;
}