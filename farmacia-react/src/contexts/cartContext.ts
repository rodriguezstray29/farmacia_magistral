import { createContext } from "react";
import type { ItemCarrito, Producto } from "../types/types";

export interface CartContextValue {
  items: ItemCarrito[];
  cantidad: number;
  subtotal: number;
  agregar: (producto: Producto) => void;
  cambiarCantidad: (productoId: number, cambio: number) => void;
  vaciar: () => void;
  syncing?: boolean;
  cartError?: string;
  refresh?: () => Promise<void>;
  isServerCart?: boolean;
  getPrincipalBranchId?: () => Promise<number>;
}

export const CartContext = createContext<CartContextValue | null>(null);

