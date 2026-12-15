import { apiRequest } from "./client";

export type PromotionType = "PORCENTAJE" | "MONTO_FIJO" | "PRECIO_ESPECIAL" | "PUNTOS_EXTRA";
export type PromotionScope = "TODOS" | "PRODUCTOS_ESPECIFICOS";

export interface PromotionRecord {
  id: number;
  nombre: string;
  descripcion: string | null;
  tipo: PromotionType | string;
  aplica_a: PromotionScope | string;
  valor: string;
  fecha_inicio: string;
  fecha_fin: string;
  compra_minima: string;
  aplica_esenciales: boolean;
  uso_maximo: number | null;
  usos_actuales: number;
  activo: boolean;
}

export interface PromotionPayload {
  nombre: string;
  descripcion?: string;
  tipo: PromotionType;
  aplica_a?: PromotionScope;
  valor: string;
  fecha_inicio: string;
  fecha_fin: string;
  compra_minima?: string;
  aplica_esenciales?: boolean;
  uso_maximo?: number;
  activo?: boolean;
}

export interface PromoCodeRecord {
  id: number;
  promocion_id: number;
  codigo: string;
  limite_usos: number | null;
  usos_actuales: number;
  fecha_inicio: string;
  fecha_fin: string;
  activo: boolean;
}

export interface PromoCodePayload {
  promocion_id: number;
  codigo: string;
  limite_usos?: number;
  fecha_inicio: string;
  fecha_fin: string;
  activo?: boolean;
}

export interface PointsBalance {
  puntos_disponibles: number;
  puntos_acumulados: number;
}

export interface PointTransactionRecord {
  id: number;
  cliente_id: number;
  venta_id: number | null;
  tipo: string;
  puntos: number;
  descripcion: string | null;
  fecha_movimiento: string;
  vence_at: string | null;
  referencia_tipo: string | null;
  referencia_id: number | null;
}

export async function fetchPromotionsAdmin(): Promise<PromotionRecord[]> {
  return apiRequest<PromotionRecord[]>("/promociones/admin", { auth: true });
}

export async function createPromotion(payload: PromotionPayload): Promise<PromotionRecord> {
  return apiRequest<PromotionRecord>("/promociones", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function updatePromotion(id: number, payload: Partial<PromotionPayload>): Promise<PromotionRecord> {
  return apiRequest<PromotionRecord>(`/promociones/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function activatePromotion(id: number): Promise<PromotionRecord> {
  return apiRequest<PromotionRecord>(`/promociones/${id}/activar`, { method: "POST", auth: true });
}

export async function deactivatePromotion(id: number): Promise<PromotionRecord> {
  return apiRequest<PromotionRecord>(`/promociones/${id}/desactivar`, { method: "POST", auth: true });
}

export async function fetchPromoCodes(): Promise<PromoCodeRecord[]> {
  return apiRequest<PromoCodeRecord[]>("/codigos-promocionales", { auth: true });
}

export async function createPromoCode(payload: PromoCodePayload): Promise<PromoCodeRecord> {
  return apiRequest<PromoCodeRecord>("/codigos-promocionales", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function activatePromoCode(id: number): Promise<PromoCodeRecord> {
  return apiRequest<PromoCodeRecord>(`/codigos-promocionales/${id}/activar`, { method: "PATCH", auth: true });
}

export async function deactivatePromoCode(id: number): Promise<PromoCodeRecord> {
  return apiRequest<PromoCodeRecord>(`/codigos-promocionales/${id}/desactivar`, { method: "PATCH", auth: true });
}

export async function fetchCustomerPoints(clienteId: number): Promise<PointsBalance> {
  return apiRequest<PointsBalance>(`/puntos/${clienteId}`, { auth: true });
}

export async function fetchCustomerPointsHistory(clienteId: number): Promise<PointTransactionRecord[]> {
  return apiRequest<PointTransactionRecord[]>(`/puntos/${clienteId}/historial`, { auth: true });
}
