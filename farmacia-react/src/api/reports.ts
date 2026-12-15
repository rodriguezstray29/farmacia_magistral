import { apiRequest } from "./client";

export interface MonthlySalesRow {
  gestion: number;
  mes: number;
  cantidad_ventas: number | string;
  total_ventas: number | string;
}

export interface TopProductRow {
  producto_id: number;
  codigo: string;
  producto: string;
  unidades_vendidas: number | string;
  importe_vendido: number | string;
}

export interface ExpiringProductRow {
  producto_id: number;
  codigo: string;
  producto: string;
  numero_lote: string;
  sucursal: string;
  fecha_vencimiento: string;
  dias_para_vencer: number;
  cantidad_actual: number;
}

export interface LowStockRow {
  producto_id: number;
  codigo: string;
  producto: string;
  sucursal_id: number;
  sucursal: string;
  stock_disponible: number | string;
  stock_minimo: number | string;
}

export interface PendingOrderRow {
  id: number;
  codigo_pedido: string;
  ci: string;
  cliente: string;
  telefono: string | null;
  tipo_entrega: string;
  estado: string;
  fecha_pedido: string;
  total: number | string;
}

export interface PendingPaymentRow {
  pago_id: number;
  pedido_id: number | null;
  venta_id: number | null;
  metodo: string;
  monto: number | string;
  referencia_externa: string | null;
  fecha_creacion: string;
}

export interface PaymentByMethodRow {
  metodo: string;
  estado: string;
  cantidad_pagos: number | string;
  monto_total: number | string;
}

export interface FrequentCustomerRow {
  cliente_id: number;
  ci: string;
  nombre_completo: string;
  compras_realizadas: number | string;
  total_comprado: number | string;
  ultima_compra: string | null;
}

export async function fetchMonthlySales(): Promise<MonthlySalesRow[]> {
  return apiRequest<MonthlySalesRow[]>("/reportes/ventas-mensuales", { auth: true });
}
export async function fetchTopProducts(): Promise<TopProductRow[]> {
  return apiRequest<TopProductRow[]>("/reportes/productos-mas-vendidos", { auth: true });
}
export async function fetchExpiringProducts(): Promise<ExpiringProductRow[]> {
  return apiRequest<ExpiringProductRow[]>("/reportes/productos-por-vencer", { auth: true });
}
export async function fetchLowStockAlerts(): Promise<LowStockRow[]> {
  return apiRequest<LowStockRow[]>("/reportes/alertas-stock-minimo", { auth: true });
}
export async function fetchPendingOrders(): Promise<PendingOrderRow[]> {
  return apiRequest<PendingOrderRow[]>("/reportes/pedidos-pendientes", { auth: true });
}
export async function fetchPendingPayments(): Promise<PendingPaymentRow[]> {
  return apiRequest<PendingPaymentRow[]>("/reportes/pagos-pendientes", { auth: true });
}
export async function fetchPaymentsByMethod(): Promise<PaymentByMethodRow[]> {
  return apiRequest<PaymentByMethodRow[]>("/reportes/pagos-por-metodo", { auth: true });
}
export async function fetchFrequentCustomers(): Promise<FrequentCustomerRow[]> {
  return apiRequest<FrequentCustomerRow[]>("/reportes/clientes-frecuentes", { auth: true });
}

export interface PurchaseBySupplierRow {
  compra_id: number;
  fecha_compra: string;
  numero_documento: string | null;
  compra_total: string | number;
  compra_estado: string;
  proveedor_id: number;
  proveedor_nombre: string;
  producto_id: number;
  producto_codigo: string;
  producto_nombre: string;
  detalle_compra_id: number;
  cantidad: number | string;
  costo_unitario: string | number;
  detalle_subtotal: string | number;
  lote_id: number | null;
  numero_lote: string | null;
}

export interface PurchaseReportFilters {
  proveedorId?: number;
  productoId?: number;
  fechaInicio?: string;
  fechaFin?: string;
  proveedorNombre?: string;
  productoNombre?: string;
}

function buildPurchaseReportQuery(filters: PurchaseReportFilters) {
  const params = new URLSearchParams();
  if (filters.proveedorId) params.set('proveedorId', String(filters.proveedorId));
  if (filters.productoId) params.set('productoId', String(filters.productoId));
  if (filters.fechaInicio) params.set('fechaInicio', filters.fechaInicio);
  if (filters.fechaFin) params.set('fechaFin', filters.fechaFin);
  if (filters.proveedorNombre) params.set('proveedorNombre', filters.proveedorNombre);
  if (filters.productoNombre) params.set('productoNombre', filters.productoNombre);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchPurchasesBySupplier(filters: PurchaseReportFilters = {}): Promise<PurchaseBySupplierRow[]> {
  return apiRequest<PurchaseBySupplierRow[]>(`/reportes/compras-proveedores${buildPurchaseReportQuery(filters)}`, { auth: true });
}


export interface SalesReportRow {
  venta_id: number;
  fecha_venta: string;
  pedido_id: number | null;
  codigo_pedido: string | null;
  cliente_id: number;
  cliente_nombre: string;
  estado: string;
  total: string | number;
  cantidad_productos: string | number;
  productos: string;
}

export interface SalesProductReportRow {
  producto_id: number;
  codigo: string;
  nombre: string;
  cantidad_vendida: string | number;
  numero_ventas: string | number;
  importe_total: string | number;
}

export interface SalesReportResponse {
  ventas: SalesReportRow[];
  productosVendidos: SalesProductReportRow[];
  resumen: {
    totalVentas: number;
    cantidadProductos: number;
    importeTotal: number;
    ticketPromedio: number;
  };
}

export interface SalesReportFilters {
  fechaInicio?: string;
  fechaFin?: string;
  productoId?: number;
  productoNombre?: string;
  estado?: string;
}

function buildSalesReportQuery(filters: SalesReportFilters) {
  const params = new URLSearchParams();
  if (filters.fechaInicio) params.set('fechaInicio', filters.fechaInicio);
  if (filters.fechaFin) params.set('fechaFin', filters.fechaFin);
  if (filters.productoId) params.set('productoId', String(filters.productoId));
  if (filters.productoNombre) params.set('productoNombre', filters.productoNombre);
  if (filters.estado) params.set('estado', filters.estado);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchSalesReport(filters: SalesReportFilters = {}): Promise<SalesReportResponse> {
  return apiRequest<SalesReportResponse>(`/reportes/ventas-detalle${buildSalesReportQuery(filters)}`, { auth: true });
}
