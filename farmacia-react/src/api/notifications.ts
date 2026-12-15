import { apiRequest } from "./client";

export type NotificationChannel = "SISTEMA" | "EMAIL";
export type NotificationStatus = "PENDIENTE" | "ENVIADA" | "LEIDA" | "FALLIDA";

export interface NotificationRecord {
  id: number;
  cliente_id: number | null;
  usuario_id: number | null;
  canal: NotificationChannel | string;
  titulo: string;
  mensaje: string;
  estado: NotificationStatus | string;
  fecha_envio: string | null;
  fecha_creacion: string;
}

export async function fetchNotifications(): Promise<NotificationRecord[]> {
  return apiRequest<NotificationRecord[]>("/notificaciones", { auth: true });
}

export async function markNotificationRead(id: number): Promise<NotificationRecord> {
  return apiRequest<NotificationRecord>(`/notificaciones/${id}/leer`, {
    method: "PATCH",
    auth: true,
  });
}
