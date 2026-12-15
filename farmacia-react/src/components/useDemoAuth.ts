import { useContext } from "react";
import { DemoAuthContext } from "../contexts/demoAuthContext";

// Devuelve el estado y las acciones de autenticaci?n.
export function useDemoAuth() {
  const context = useContext(DemoAuthContext);
  if (!context) {
    throw new Error("useDemoAuth debe usarse dentro de DemoAuthProvider.");
  }
  return context;
}
