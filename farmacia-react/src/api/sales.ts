import { apiRequest } from "./client";

export type SaleOrigin = "MOSTRADOR" | "PEDIDO_WEB" | "OTRO";
export type SaleStatus = "COMPLETADA" | "ANULADA" | "DEVUELTA";

export interface Sale {
  id: number;
  pedido_id: number | null;
  cliente_id: number;
  sucursal_id: number;
  usuario_id: number | null;
  origen: SaleOrigin;
  fecha_venta: string;
  subtotal: string;
  descuento: string;
  total: string;
  estado: SaleStatus;
  observaciones: string | null;
}

export interface SaleDetail {
  id: number;
  venta_id: number;
  producto_id: number;
  lote_id: number;
  cantidad: number;
  precio_unitario: string;
  descuento_unitario: string;
  subtotal: string;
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

export interface Receipt {
  id: number;
  venta_id: number;
  numero_comprobante: string;
  tipo: "COMPROBANTE_INTERNO" | "RECIBO" | "NOTA_VENTA";
  nit_cliente: string | null;
  razon_social: string | null;
  subtotal: string;
  descuento: string;
  total: string;
  fecha_emision: string;
  archivo_url: string | null;
  estado: "BORRADOR" | "EMITIDO" | "ANULADO" | "ERROR_EMISION";
}

export async function fetchSales(): Promise<Sale[]> {
  return apiRequest<Sale[]>("/ventas", { auth: true });
}

export async function fetchSaleById(id: number): Promise<Sale> {
  return apiRequest<Sale>(`/ventas/${id}`, { auth: true });
}

export async function fetchSaleDetails(id: number): Promise<SaleDetail[]> {
  return apiRequest<SaleDetail[]>(`/ventas/${id}/detalles`, { auth: true });
}

export async function createSaleFromOrder(pedidoId: number): Promise<Sale> {
  return apiRequest<Sale>(`/ventas/desde-pedido/${pedidoId}`, {
    method: "POST",
    auth: true,
  });
}

export async function fetchPaymentsBySale(ventaId: number): Promise<Payment[]> {
  return apiRequest<Payment[]>(`/pagos/venta/${ventaId}`, { auth: true });
}

export async function fetchReceiptsBySale(ventaId: number): Promise<Receipt[]> {
  return apiRequest<Receipt[]>(`/comprobantes/venta/${ventaId}`, { auth: true });
}

export async function createReceipt(ventaId: number): Promise<Receipt> {
  return apiRequest<Receipt>(`/comprobantes/venta/${ventaId}`, {
    method: "POST",
    auth: true,
  });
}


export async function fetchSalesByCustomer(clienteId: number): Promise<Sale[]> {
  return apiRequest<Sale[]>(`/ventas/cliente/${clienteId}`, { auth: true });
}
