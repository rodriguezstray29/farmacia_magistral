import { apiRequest } from "./client";

export interface CartProduct {
  id: number;
  nombre: string;
  precio_venta: string | number;
  presentacion?: string | null;
  codigo?: string;
  imagen_url?: string | null;
}

export interface CartDetailItem {
  id: number;
  carrito_id: number;
  producto_id: number;
  cantidad: number;
  producto?: CartProduct | null;
  subtotal?: number;
}

export interface CartResponse {
  cart: { id: number; cliente_id: number; sucursal_id: number; estado: string };
  items: CartDetailItem[];
  total: number;
}

export async function fetchCart(): Promise<CartResponse | null> {
  return apiRequest<CartResponse | null>("/carrito", { auth: true });
}

export async function addCartItem(payload: { sucursal_id: number; producto_id: number; cantidad: number }): Promise<CartDetailItem> {
  return apiRequest<CartDetailItem>("/carrito/items", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function updateCartItemQty(itemId: number, cantidad: number): Promise<CartDetailItem> {
  return apiRequest<CartDetailItem>(`/carrito/items/${itemId}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify({ cantidad }),
  });
}

export async function removeCartItem(itemId: number): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/carrito/items/${itemId}`, {
    method: "DELETE",
    auth: true,
  });
}
