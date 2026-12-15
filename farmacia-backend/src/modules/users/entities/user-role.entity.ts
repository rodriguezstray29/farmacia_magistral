import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from './user.entity.js';
import { Role } from '../../roles/entities/role.entity.js';

@Entity('usuarios_roles')
export class UserRole {
  @PrimaryColumn({ name: 'usuario_id', type: 'bigint', unsigned: true })
  usuario_id: number;

  @PrimaryColumn({ name: 'rol_id', type: 'bigint', unsigned: true })
  rol_id: number;

  // relations omitted to avoid circular imports
}