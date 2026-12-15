import { useContext } from "react";
import { CartContext } from "../contexts/cartContext";

// Devuelve el estado y las acciones del carrito.
export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart debe utilizarse dentro de CartProvider.");
  }

  return context;
}
