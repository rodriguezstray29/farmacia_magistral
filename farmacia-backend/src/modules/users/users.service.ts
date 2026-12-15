import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { User } from './entities/user.entity.js';
import { UserRole } from './entities/user-role.entity.js';
import { Role } from '../roles/entities/role.entity.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

type PublicUser = Omit<User, 'hash_contrasena'>;
type UserRoleSummary = { id: number; nombre: string };
export type PublicUserWithRoles = PublicUser & { roles: UserRoleSummary[] };

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(UserRole) private readonly userRoleRepo: Repository<UserRole>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
  ) {}

  private toPublicUser(user: User): PublicUser {
    const { hash_contrasena, ...publicUser } = user;
    return publicUser;
  }

  private async findUserEntity(id: number): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  private async getRolesByUserIds(userIds: number[]): Promise<Map<number, UserRoleSummary[]>> {
    const map = new Map<number, UserRoleSummary[]>();
    if (userIds.length === 0) return map;

    const userRoles = await this.userRoleRepo.find({ where: { usuario_id: In(userIds) } });
    const roleIds = [...new Set(userRoles.map((ur) => ur.rol_id))];
    const roles = roleIds.length > 0 ? await this.roleRepo.find({ where: { id: In(roleIds) } }) : [];
    const roleMap = new Map(roles.map((r) => [r.id, { id: r.id, nombre: r.nombre }]));

    for (const ur of userRoles) {
      const list = map.get(ur.usuario_id) ?? [];
      const role = roleMap.get(ur.rol_id);
      if (role) list.push(role);
      map.set(ur.usuario_id, list);
    }

    for (const id of userIds) {
      if (!map.has(id)) map.set(id, []);
    }

    return map;
  }

  private async attachRoles(user: User): Promise<PublicUserWithRoles> {
    const rolesMap = await this.getRolesByUserIds([user.id]);
    return { ...this.toPublicUser(user), roles: rolesMap.get(user.id) ?? [] };
  }

  async findAll(): Promise<PublicUserWithRoles[]> {
    const users = await this.userRepo.find({ order: { id: 'ASC' } });
    const rolesMap = await this.getRolesByUserIds(users.map((u) => u.id));
    return users.map((user) => ({ ...this.toPublicUser(user), roles: rolesMap.get(user.id) ?? [] }));
  }

  async findOne(id: number): Promise<PublicUserWithRoles> {
    const user = await this.findUserEntity(id);
    return this.attachRoles(user);
  }

  async update(id: number, dto: UpdateUserDto): Promise<PublicUserWithRoles> {
    const user = await this.findUserEntity(id);

    if (dto.nombre_completo !== undefined) user.nombre_completo = dto.nombre_completo.trim();
    if (dto.correo_electronico !== undefined) {
      const email = dto.correo_electronico.trim();
      user.correo_electronico = email ? email.toLowerCase() : null;
    }
    if (dto.telefono !== undefined) {
      const tel = dto.telefono.trim();
      user.telefono = tel ? tel : null;
    }

    const saved = await this.userRepo.save(user);
    return this.attachRoles(saved);
  }

  async assignRole(userId: number, roleId: number): Promise<UserRole> {
    await this.findUserEntity(userId);
    const role = await this.roleRepo.findOne({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Rol no encontrado');

    const existing = await this.userRoleRepo.findOne({ where: { usuario_id: userId, rol_id: roleId } });
    if (existing) throw new ConflictException('El usuario ya tiene asignado ese rol');

    const ur = this.userRoleRepo.create({ usuario_id: userId, rol_id: roleId });
    return this.userRoleRepo.save(ur);
  }

  async removeRole(userId: number, roleId: number): Promise<{ ok: true }> {
    await this.findUserEntity(userId);
    const role = await this.roleRepo.findOne({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Rol no encontrado');

    const existing = await this.userRoleRepo.findOne({ where: { usuario_id: userId, rol_id: roleId } });
    if (!existing) throw new NotFoundException('El usuario no tiene asignado ese rol');

    await this.userRoleRepo.delete({ usuario_id: userId, rol_id: roleId });
    return { ok: true };
  }

  async deactivate(id: number): Promise<PublicUserWithRoles> {
    const user = await this.findUserEntity(id);
    user.activo = false;
    const updatedUser = await this.userRepo.save(user);
    return this.attachRoles(updatedUser);
  }

  async activate(id: number): Promise<PublicUserWithRoles> {
    const user = await this.findUserEntity(id);
    user.activo = true;
    const updatedUser = await this.userRepo.save(user);
    return this.attachRoles(updatedUser);
  }

  async hasRole(userId: number, roleName: string): Promise<boolean> {
    const userRoles = await this.userRoleRepo.find({
      where: { usuario_id: userId },
    });

    const roleIds = userRoles.map((ur) => ur.rol_id);
    if (roleIds.length === 0) return false;

    const role = await this.roleRepo.findOne({
      where: { id: In(roleIds), nombre: roleName },
    });

    return !!role;
  }
}
