import { apiRequest } from "./client";

export type OrderStatus =
  | "PENDIENTE"
  | "RESERVADO"
  | "CONFIRMADO"
  | "EN_PREPARACION"
  | "LISTO_PARA_RETIRO"
  | "EN_CAMINO"
  | "ENTREGADO"
  | "CANCELADO"
  | "VENCIDO";

export type DeliveryType = "DELIVERY" | "RETIRO_SUCURSAL";
export type PaymentMoment = "AL_PEDIR" | "AL_RETIRAR" | "AL_RECIBIR";

export interface Order {
  id: number;
  codigo_pedido: string;
  cliente_id: number;
  sucursal_id: number;
  direccion_id: number | null;
  zona_delivery_id: number | null;
  tipo_entrega: DeliveryType;
  estado: OrderStatus;
  momento_pago: PaymentMoment;
  fecha_pedido: string;
  fecha_reserva_hasta: string | null;
  subtotal: string;
  descuento: string;
  costo_delivery: string;
  total: string;
  codigo_promocional_id: number | null;
  observaciones: string | null;
  entrega_nombre: string | null;
  entrega_telefono: string | null;
  entrega_direccion: string | null;
  entrega_referencia: string | null;
}

export interface UpdateOrderStatePayload {
  estado_nuevo: OrderStatus;
  comentario?: string;
}

export interface DeliveryAssignment {
  id: number;
  pedido_id: number;
  usuario_id: number | null;
  estado: "ASIGNADO" | "EN_CAMINO" | "ENTREGADO" | "NO_ENTREGADO" | "CANCELADO";
  fecha_asignacion: string;
  fecha_entrega: string | null;
  receptor_nombre: string | null;
  observaciones: string | null;
}

export interface DeliveryEvent {
  id: number;
  asignacion_id: number;
  usuario_id: number | null;
  estado: string;
  detalle: string | null;
  fecha_evento: string;
}

export interface Payment {
  id: number;
  venta_id: number | null;
  pedido_id: number | null;
  metodo: "EFECTIVO" | "TARJETA" | "TRANSFERENCIA" | "QR" | "OTRO";
  monto: string;
  estado: "PENDIENTE" | "CONFIRMADO" | "RECHAZADO" | "REEMBOLSO_PARCIAL" | "REEMBOLSADO";
  referencia_externa: string | null;
  fecha_pago: string | null;
  fecha_creacion: string;
}

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDIENTE: ["RESERVADO", "CONFIRMADO", "CANCELADO", "VENCIDO"],
  RESERVADO: ["CONFIRMADO", "CANCELADO", "VENCIDO"],
  CONFIRMADO: ["EN_PREPARACION", "CANCELADO"],
  EN_PREPARACION: ["LISTO_PARA_RETIRO", "CANCELADO"],
  LISTO_PARA_RETIRO: ["EN_CAMINO", "ENTREGADO", "CANCELADO"],
  EN_CAMINO: ["ENTREGADO", "CANCELADO"],
  ENTREGADO: [],
  CANCELADO: [],
  VENCIDO: [],
};

export async function fetchOrders(clienteId?: number): Promise<Order[]> {
  const qs = clienteId ? `?clienteId=${encodeURIComponent(String(clienteId))}` : "";
  return apiRequest<Order[]>(`/pedidos${qs}`, { auth: true });
}

export async function fetchOrderById(id: number): Promise<Order> {
  return apiRequest<Order>(`/pedidos/${id}`, { auth: true });
}

export interface OrderCustomerSummary {
  id: number;
  nombre_completo: string | null;
  ci: string | null;
  telefono: string | null;
  correo_electronico: string | null;
}

export interface OrderDetailItem {
  id: number;
  pedido_id: number;
  producto_id: number;
  cantidad: number;
  precio_unitario: string;
  descuento_unitario: string;
  subtotal: string;
  producto: {
    id: number;
    codigo: string;
    nombre: string;
    presentacion: string | null;
  } | null;
}

export interface OrderHistoryItem {
  id: number;
  pedido_id: number;
  usuario_id: number | null;
  usuario: { id: number; nombre_completo: string | null; nombre_usuario: string | null } | null;
  estado_anterior: string | null;
  estado_nuevo: string;
  comentario: string | null;
  fecha_cambio: string;
}

export interface OrderReservationItem {
  id: number;
  pedido_id: number;
  detalle_pedido_id: number;
  lote_id: number;
  cantidad: number;
  estado: string;
  fecha_reserva: string;
  fecha_expiracion: string | null;
  lote: { id: number; numero_lote: string | null; fecha_vencimiento: string | null } | null;
  producto: { id: number; codigo: string; nombre: string } | null;
}

export interface OrderFullDetail extends Order {
  cliente: OrderCustomerSummary | null;
  detalles: OrderDetailItem[];
  historial_estados: OrderHistoryItem[];
  reservas: OrderReservationItem[];
  pagos: Payment[];
}

export async function fetchOrderDetail(id: number): Promise<OrderFullDetail> {
  return apiRequest<OrderFullDetail>(`/pedidos/${id}/detalle`, { auth: true });
}

export async function fetchMyOrderDetailByCode(codigo: string): Promise<OrderFullDetail> {
  return apiRequest<OrderFullDetail>(`/pedidos/codigo/${encodeURIComponent(codigo)}/detalle`, { auth: true });
}

export async function updateOrderState(id: number, payload: UpdateOrderStatePayload): Promise<Order> {
  return apiRequest<Order>(`/pedidos/${id}/estado`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function fetchDeliveryAssignmentsByOrder(pedidoId: number): Promise<DeliveryAssignment[]> {
  return apiRequest<DeliveryAssignment[]>(`/entregas/pedido/${pedidoId}`, { auth: true });
}

export async function fetchDeliveryEvents(asignacionId: number): Promise<DeliveryEvent[]> {
  return apiRequest<DeliveryEvent[]>(`/entregas/asignacion/${asignacionId}/eventos`, { auth: true });
}

export async function fetchPayments(): Promise<Payment[]> {
  return apiRequest<Payment[]>("/pagos", { auth: true });
}

export interface CreatePaymentPayload {
  pedido_id?: number;
  venta_id?: number;
  metodo: "EFECTIVO" | "QR";
  monto: number;
  estado?: "PENDIENTE" | "CONFIRMADO";
  referencia_externa?: string;
}

export async function createPayment(payload: CreatePaymentPayload): Promise<Payment> {
  const body: Record<string, unknown> = {
    metodo: payload.metodo,
    monto: Number(payload.monto),
  };
  if (payload.pedido_id !== undefined) body.pedido_id = Number(payload.pedido_id);
  if (payload.venta_id !== undefined) body.venta_id = Number(payload.venta_id);
  if (payload.estado !== undefined) body.estado = payload.estado;
  if (payload.referencia_externa !== undefined) body.referencia_externa = payload.referencia_externa;

  return apiRequest<Payment>("/pagos", {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });
}

export async function updatePaymentState(
  id: number,
  estado: "CONFIRMADO" | "RECHAZADO",
): Promise<Payment> {
  return apiRequest<Payment>(`/pagos/${id}/estado`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify({ estado }),
  });
}

export interface CreateOrderPayload {
  sucursal_id: number;
  tipo_entrega: DeliveryType;
  direccion_id?: number;
  zona_delivery_id?: number;
  momento_pago?: PaymentMoment;
  observaciones?: string;
  entrega_nombre?: string;
  entrega_telefono?: string;
  entrega_direccion?: string;
  entrega_referencia?: string;
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  return apiRequest<Order>("/pedidos", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export interface DeliveryZone {
  id: number;
  sucursal_id: number;
  nombre: string;
  descripcion?: string | null;
  costo_delivery?: string | number;
  tiempo_estimado_min?: number | null;
  activo: boolean;
}

export interface CustomerAddress {
  id: number;
  cliente_id: number;
  zona_delivery_id: number | null;
  alias: string | null;
  direccion: string;
  referencia: string | null;
  ciudad: string;
  es_principal: boolean | number;
  activo: boolean | number;
  zona_nombre?: string | null;
  costo_delivery?: string | number | null;
  sucursal_id?: number | null;
}

export async function fetchDeliveryZones(sucursalId?: number): Promise<DeliveryZone[]> {
  const qs = sucursalId ? `?sucursalId=${encodeURIComponent(String(sucursalId))}` : "";
  return apiRequest<DeliveryZone[]>(`/zonas-entrega${qs}`);
}

export async function fetchMyAddresses(): Promise<CustomerAddress[]> {
  return apiRequest<CustomerAddress[]>("/clientes/me/direcciones", { auth: true });
}

export async function createMyAddress(payload: { direccion: string; referencia?: string; zona_delivery_id?: number; alias?: string; ciudad?: string }): Promise<CustomerAddress> {
  return apiRequest<CustomerAddress>("/clientes/me/direcciones", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

