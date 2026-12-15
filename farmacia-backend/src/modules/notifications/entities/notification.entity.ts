import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('notificaciones')
export class Notification {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'cliente_id', type: 'bigint', unsigned: true, nullable: true })
  cliente_id: number | null;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuario_id: number | null;

  @Column({ type: 'enum', enum: ['SISTEMA','EMAIL'], default: 'SISTEMA' })
  canal: string;

  @Column({ type: 'varchar', length: 150 })
  titulo: string;

  @Column({ type: 'text' })
  mensaje: string;

  @Column({ type: 'enum', enum: ['PENDIENTE','ENVIADA','LEIDA','FALLIDA'], default: 'PENDIENTE' })
  estado: string;

  @Column({ name: 'fecha_envio', type: 'timestamp', nullable: true })
  fecha_envio: Date | null;

  @Column({ name: 'fecha_creacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion: Date;
}