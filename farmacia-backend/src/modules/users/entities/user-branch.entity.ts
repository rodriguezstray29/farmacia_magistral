import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from './user.entity.js';
import { Branch } from '../../branches/entities/branch.entity.js';

@Entity('usuarios_sucursales')
export class UserBranch {
  @PrimaryColumn({ name: 'sucursal_id', type: 'bigint', unsigned: true })
  sucursal_id: number;

  @PrimaryColumn({ name: 'usuario_id', type: 'bigint', unsigned: true })
  usuario_id: number;

  @Column({ type: 'boolean', default: false })
  es_principal: boolean;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @ManyToOne(() => Branch, (b) => b.usuarios_sucursales, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sucursal_id' })
  sucursal: Branch;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' })
  usuario: User;
}