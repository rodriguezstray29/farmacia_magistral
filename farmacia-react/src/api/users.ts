import { apiRequest } from "./client";

export interface UserRoleSummary {
  id: number;
  nombre: string;
}

export interface AdminUserRecord {
  id: number;
  nombre_completo: string;
  nombre_usuario: string;
  correo_electronico: string | null;
  telefono: string | null;
  activo: boolean;
  ultimo_acceso: string | null;
  fecha_creacion: string;
  fecha_actualizacion: string;
  roles?: UserRoleSummary[];
}

export interface RoleRecord {
  id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  fecha_creacion: string;
}

export interface PermissionRecord {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
}

export interface RegisterUserPayload {
  nombre_completo: string;
  nombre_usuario: string;
  correo_electronico?: string;
  password: string;
  telefono?: string;
  activo?: boolean;
}

export interface UpdateUserPayload {
  nombre_completo?: string;
  correo_electronico?: string;
  telefono?: string;
}

export async function fetchUsers(): Promise<AdminUserRecord[]> {
  return apiRequest<AdminUserRecord[]>("/users", { auth: true });
}

export async function createUser(payload: RegisterUserPayload): Promise<AdminUserRecord> {
  return apiRequest<AdminUserRecord>("/auth/register/user", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function updateUser(id: number, payload: UpdateUserPayload): Promise<AdminUserRecord> {
  return apiRequest<AdminUserRecord>(`/users/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function activateUser(id: number): Promise<AdminUserRecord> {
  return apiRequest<AdminUserRecord>(`/users/${id}/activate`, { method: "PATCH", auth: true });
}

export async function deactivateUser(id: number): Promise<AdminUserRecord> {
  return apiRequest<AdminUserRecord>(`/users/${id}/deactivate`, { method: "PATCH", auth: true });
}

export async function assignUserRole(userId: number, roleId: number): Promise<{ usuario_id: number; rol_id: number }> {
  return apiRequest<{ usuario_id: number; rol_id: number }>(`/users/${userId}/roles/${roleId}`, {
    method: "POST",
    auth: true,
  });
}

export async function removeUserRole(userId: number, roleId: number): Promise<{ ok: true }> {
  return apiRequest<{ ok: true }>(`/users/${userId}/roles/${roleId}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function fetchRoles(): Promise<RoleRecord[]> {
  return apiRequest<RoleRecord[]>("/roles", { auth: true });
}

export async function fetchPermissions(): Promise<PermissionRecord[]> {
  return apiRequest<PermissionRecord[]>("/roles/permissions", { auth: true });
}
