import { apiRequest } from "./client";

export interface AuditLogRecord {
  id: number | string;
  usuario_id: number | null;
  cliente_id: number | null;
  sucursal_id: number | null;
  accion: string;
  modulo: string;
  entidad: string | null;
  entidad_id: number | null;
  descripcion: string | null;
  valores_anteriores: unknown;
  valores_nuevos: unknown;
  direccion_ip: string | null;
  agente_usuario: string | null;
  fecha_evento: string;
}

export async function fetchAuditLogs(): Promise<AuditLogRecord[]> {
  return apiRequest<AuditLogRecord[]>("/auditoria", { auth: true });
}
