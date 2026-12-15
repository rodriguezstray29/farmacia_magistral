import { apiRequest } from "./client";

export interface PurchaseDetailPayload {
  producto_id: number;
  cantidad: number;
  costo_unitario: number;
  numero_lote: string;
  fecha_fabricacion?: string;
  fecha_vencimiento: string;
  precio_venta?: number;
}

export interface CreatePurchasePayload {
  sucursal_id: number;
  proveedor_id: number;
  numero_documento?: string;
  fecha_compra?: string;
  observaciones?: string;
  detalles: PurchaseDetailPayload[];
}

export interface PurchasePaymentSummary {
  total_pagado: number;
  saldo_pendiente: number;
  estado_pago: "PENDIENTE" | "PARCIAL" | "PAGADO";
  disponible?: boolean;
}

export interface PurchasePayment {
  id: number;
  compra_id: number;
  proveedor_id: number;
  usuario_id: number | null;
  monto: string;
  metodo: "EFECTIVO" | "TRANSFERENCIA" | "QR" | "TARJETA" | "OTRO";
  fecha_pago: string;
  referencia: string | null;
  observaciones: string | null;
  estado: "PENDIENTE" | "CONFIRMADO" | "ANULADO";
  fecha_creacion?: string;
}

export interface PurchasePaymentsResponse {
  compra_id: number;
  total_compra: number;
  total_pagado: number;
  saldo_pendiente: number;
  estado_pago: "PENDIENTE" | "PARCIAL" | "PAGADO";
  disponible?: boolean;
  pagos: PurchasePayment[];
}

export interface Purchase {
  id: number;
  sucursal_id: number;
  proveedor_id: number;
  usuario_id: number;
  numero_documento: string | null;
  fecha_compra: string;
  subtotal: string;
  descuento: string;
  total: string;
  estado: string;
  observaciones: string | null;
  proveedor?: { id: number; nombre: string } | null;
  sucursal?: { id: number; nombre: string } | null;
  detalles?: PurchaseDetailLine[];
  pago_resumen?: PurchasePaymentSummary;
}

export interface PurchaseDetailLine {
  id: number;
  compra_id: number;
  producto_id: number;
  cantidad: number;
  costo_unitario: string;
  subtotal: string;
  producto?: { id: number; codigo: string; nombre: string } | null;
  lote?: {
    id: number;
    numero_lote: string;
    fecha_fabricacion: string | null;
    fecha_vencimiento: string;
    cantidad_inicial: number;
    cantidad_actual: number;
    estado: string;
  } | null;
}

export interface Branch {
  id: number;
  nombre: string;
  direccion?: string;
  activo?: boolean;
}

export interface InventoryBatch {
  id: number;
  detalle_compra_id: number | null;
  sucursal_id: number;
  producto_id: number;
  numero_lote: string;
  fecha_fabricacion: string | null;
  fecha_vencimiento: string;
  cantidad_inicial: number;
  cantidad_actual: number;
  costo_unitario: string;
  estado: string;
  fecha_creacion?: string;
  producto?: { id: number; codigo: string; nombre: string } | null;
  sucursal?: { id: number; nombre: string } | null;
}

export interface StockMovement {
  id: number;
  sucursal_id: number;
  producto_id: number;
  lote_id: number | null;
  usuario_id: number | null;
  tipo: string;
  cantidad: number;
  referencia_tipo: string | null;
  referencia_id: number | null;
  motivo: string | null;
  fecha_movimiento: string;
  producto?: { id: number; codigo: string; nombre: string } | null;
  sucursal?: { id: number; nombre: string } | null;
  lote?: { id: number; numero_lote: string } | null;
}

export interface ExpiringLotAlert {
  producto_id: number;
  codigo: string;
  producto: string;
  numero_lote: string;
  sucursal: string;
  fecha_vencimiento: string;
  dias_para_vencer: number;
  cantidad_actual: number;
}

export interface LowStockAlert {
  producto_id: number;
  codigo: string;
  producto: string;
  sucursal_id: number;
  sucursal: string;
  stock_disponible: number | string;
  stock_minimo: number | string;
}

export interface AdjustStockPayload {
  sucursal_id: number;
  producto_id: number;
  lote_id?: number;
  cantidad: number;
  tipo: "AJUSTE_POSITIVO" | "AJUSTE_NEGATIVO";
  motivo: string;
}

export interface OpeningInventoryItemPayload {
  producto_id: number;
  cantidad: number;
  costo_unitario?: number;
  numero_lote: string;
  fecha_fabricacion?: string;
  fecha_vencimiento: string;
}

export interface CreateOpeningInventoryPayload {
  sucursal_id: number;
  motivo: string;
  items: OpeningInventoryItemPayload[];
}

export interface InventoryStats {
  filtros: { sucursal_id: number | null; desde: string | null; hasta: string | null };
  kpis: {
    productos_activos: number;
    total_unidades: number;
    unidades_disponibles: number;
    productos_agotados: number;
    productos_stock_bajo: number;
    lotes_por_vencer_30_dias: number;
    lotes_vencidos: number;
    valor_inventario: number;
    compras_periodo: number;
    monto_compras_periodo: number;
  };
  movimientos_por_tipo: Array<{ tipo: string; cantidad: number; registros: number }>;
  inventario_por_categoria: Array<{ categoria_id: number; categoria: string; unidades_disponibles: number; valor_inventario: number }>;
  productos_mayor_existencia: Array<{ producto_id: number; codigo: string; producto: string; sucursal_id: number; sucursal: string; stock_disponible: number }>;
  productos_menor_existencia: Array<{ producto_id: number; codigo: string; producto: string; sucursal_id: number; sucursal: string; stock_disponible: number }>;
  alertas_stock_bajo: LowStockAlert[];
  productos_agotados_detalle: Array<{ producto_id: number; codigo: string; producto: string; sucursal_id: number; sucursal: string; stock_disponible: number }>;
  notas: string[];
}

export async function fetchPurchases(): Promise<Purchase[]> {
  return apiRequest<Purchase[]>("/inventario/compras", { auth: true });
}

export async function fetchPurchaseById(id: number): Promise<Purchase> {
  return apiRequest<Purchase>(`/inventario/compras/${id}`, { auth: true });
}

export async function fetchPurchasePayments(compraId: number): Promise<PurchasePaymentsResponse> {
  return apiRequest<PurchasePaymentsResponse>(`/inventario/compras/${compraId}/pagos`, { auth: true });
}

export async function createPurchasePayment(compraId: number, payload: {
  monto: number; metodo: "EFECTIVO" | "TRANSFERENCIA" | "QR" | "TARJETA" | "OTRO"; fecha_pago?: string; referencia?: string; observaciones?: string;
}): Promise<PurchasePayment> {
  return apiRequest<PurchasePayment>(`/inventario/compras/${compraId}/pagos`, {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function confirmPurchasePayment(pagoId: number): Promise<PurchasePayment> {
  return apiRequest<PurchasePayment>(`/inventario/compras/pagos/${pagoId}/confirmar`, { method: "PATCH", auth: true });
}

export async function cancelPurchasePayment(pagoId: number): Promise<PurchasePayment> {
  return apiRequest<PurchasePayment>(`/inventario/compras/pagos/${pagoId}/anular`, { method: "PATCH", auth: true });
}

export async function createPurchase(payload: CreatePurchasePayload): Promise<Purchase> {
  return apiRequest<Purchase>("/inventario/compras", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function fetchBranches(): Promise<Branch[]> {
  return apiRequest<Branch[]>("/sucursales", { auth: true });
}

export async function fetchStock(sucursalId: number, productoId: number): Promise<number> {
  return apiRequest<number>(`/inventario/stock/${sucursalId}/${productoId}`, { auth: true });
}

export async function fetchFefoBatches(productoId: number, sucursalId: number): Promise<InventoryBatch[]> {
  return apiRequest<InventoryBatch[]>(`/inventario/lotes/fefo/${productoId}/${sucursalId}`, { auth: true });
}

export async function fetchBatches(params?: { sucursalId?: number; productoId?: number; estado?: string }): Promise<InventoryBatch[]> {
  const q = new URLSearchParams();
  if (params?.sucursalId) q.set("sucursalId", String(params.sucursalId));
  if (params?.productoId) q.set("productoId", String(params.productoId));
  if (params?.estado) q.set("estado", params.estado);
  const suffix = q.toString() ? `?${q.toString()}` : "";
  return apiRequest<InventoryBatch[]>(`/inventario/lotes${suffix}`, { auth: true });
}

export async function fetchMovements(params?: {
  sucursalId?: number; productoId?: number; loteId?: number; tipo?: string; desde?: string; hasta?: string; limit?: number;
}): Promise<StockMovement[]> {
  const q = new URLSearchParams();
  if (params?.sucursalId) q.set("sucursalId", String(params.sucursalId));
  if (params?.productoId) q.set("productoId", String(params.productoId));
  if (params?.loteId) q.set("loteId", String(params.loteId));
  if (params?.tipo) q.set("tipo", params.tipo);
  if (params?.desde) q.set("desde", params.desde);
  if (params?.hasta) q.set("hasta", params.hasta);
  if (params?.limit) q.set("limit", String(params.limit));
  const suffix = q.toString() ? `?${q.toString()}` : "";
  return apiRequest<StockMovement[]>(`/inventario/movimientos${suffix}`, { auth: true });
}

export async function createOpeningInventory(payload: CreateOpeningInventoryPayload): Promise<{ ok: boolean; cantidad_lotes: number; lotes: InventoryBatch[] }> {
  return apiRequest("/inventario/apertura", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function fetchExpiringAlerts(days = 90): Promise<ExpiringLotAlert[]> {
  return apiRequest<ExpiringLotAlert[]>(`/inventario/alertas/vencimiento?days=${encodeURIComponent(String(days))}`, { auth: true });
}

export async function fetchLowStockAlerts(): Promise<LowStockAlert[]> {
  return apiRequest<LowStockAlert[]>("/inventario/alertas/stock-minimo", { auth: true });
}

export async function adjustStock(payload: AdjustStockPayload): Promise<InventoryBatch> {
  return apiRequest<InventoryBatch>("/inventario/ajustes", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function fetchInventoryStats(params?: { sucursalId?: number; desde?: string; hasta?: string }): Promise<InventoryStats> {
  const q = new URLSearchParams();
  if (params?.sucursalId) q.set("sucursalId", String(params.sucursalId));
  if (params?.desde) q.set("desde", params.desde);
  if (params?.hasta) q.set("hasta", params.hasta);
  const suffix = q.toString() ? `?${q.toString()}` : "";
  return apiRequest<InventoryStats>(`/inventario/estadisticas${suffix}`, { auth: true });
}
