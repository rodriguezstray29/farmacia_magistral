import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { UserBranch } from '../../users/entities/user-branch.entity.js';

@Entity('sucursales')
export class Branch {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({ type: 'varchar', length: 255 })
  direccion: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  telefono: string | null;

  @Column({ type: 'varchar', length: 100, default: 'La Paz' })
  ciudad: string;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion: Date;

  @OneToMany(() => UserBranch, (ub) => ub.sucursal)
  usuarios_sucursales: UserBranch[];
}