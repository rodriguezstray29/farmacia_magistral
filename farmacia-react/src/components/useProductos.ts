import { useContext } from "react";
import { ProductosContext } from "../contexts/productosContext";

// Devuelve los productos y sus acciones de gesti?n.
export function useProductos() {
  const context = useContext(ProductosContext);

  if (!context) {
    throw new Error("useProductos debe utilizarse dentro de ProductosProvider.");
  }

  return context;
}
