import { createContext } from "react";
import type { Producto } from "../types/types";

export type NuevoProducto = Omit<Producto, "id" | "codigo">;

export interface ProductosContextValue {
  productos: Producto[];
  cargando: boolean;
  error: string;
  recargarProductos: () => Promise<void>;
  agregarProducto: (producto: NuevoProducto) => void;
  modificarProducto: (productoId: number, cambios: Partial<NuevoProducto>) => void;
  cambiarEstadoProducto: (productoId: number) => void;
}

export const ProductosContext = createContext<ProductosContextValue | null>(
  null,
);
