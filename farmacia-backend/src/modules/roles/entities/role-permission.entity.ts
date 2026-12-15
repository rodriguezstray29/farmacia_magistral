import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Role } from './role.entity.js';
import { Permission } from './permission.entity.js';

@Entity('roles_permisos')
export class RolePermission {
  @PrimaryColumn({ name: 'rol_id', type: 'bigint', unsigned: true })
  rol_id: number;

  @PrimaryColumn({ name: 'permiso_id', type: 'bigint', unsigned: true })
  permiso_id: number;

  @ManyToOne(() => Role, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'rol_id' })
  rol: Role;

  @ManyToOne(() => Permission, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'permiso_id' })
  permiso: Permission;
}