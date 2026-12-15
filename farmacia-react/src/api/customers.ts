import { apiRequest } from "./client";

export interface CustomerRecord {
  id: number;
  ci: string;
  nombre_completo: string;
  correo_electronico: string | null;
  telefono: string;
  fecha_registro: string;
  activo: boolean;
  acepta_notificaciones: boolean;
  puntos_disponibles: number;
  puntos_acumulados: number;
  fecha_actualizacion: string;
}

export interface CustomerPayload {
  ci: string;
  nombre_completo: string;
  correo_electronico?: string;
  telefono: string;
  activo?: boolean;
  acepta_notificaciones?: boolean;
}

export async function fetchCustomers(): Promise<CustomerRecord[]> {
  return apiRequest<CustomerRecord[]>("/customers", { auth: true });
}

export async function createCustomer(payload: CustomerPayload): Promise<CustomerRecord> {
  return apiRequest<CustomerRecord>("/customers", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function updateCustomer(id: number, payload: Partial<CustomerPayload>): Promise<CustomerRecord> {
  return apiRequest<CustomerRecord>(`/customers/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function deactivateCustomer(id: number): Promise<CustomerRecord> {
  return apiRequest<CustomerRecord>(`/customers/${id}/deactivate`, {
    method: "PATCH",
    auth: true,
  });
}

export async function activateCustomer(id: number): Promise<CustomerRecord> {
  return apiRequest<CustomerRecord>(`/customers/${id}/activate`, {
    method: "PATCH",
    auth: true,
  });
}
