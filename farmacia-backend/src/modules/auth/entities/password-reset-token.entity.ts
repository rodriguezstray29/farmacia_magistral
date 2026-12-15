import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { Customer } from '../../customers/entities/customer.entity.js';

@Entity('tokens_restablecimiento_contrasena')
export class PasswordResetToken {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuario_id: number | null;

  @Column({ name: 'cliente_id', type: 'bigint', unsigned: true, nullable: true })
  cliente_id: number | null;

  @Column({ name: 'token_hash', type: 'char', length: 64, unique: true })
  token_hash: string;

  @Column({ name: 'fecha_expiracion', type: 'timestamp' })
  fecha_expiracion: Date;

  @Column({ name: 'fecha_uso', type: 'timestamp', nullable: true })
  fecha_uso: Date | null;

  @Column({ name: 'fecha_creacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion: Date;

  @ManyToOne(() => User, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' })
  usuario: User | null;

  @ManyToOne(() => Customer, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cliente_id' })
  cliente: Customer | null;
}