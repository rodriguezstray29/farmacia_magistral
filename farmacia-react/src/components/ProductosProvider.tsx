import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ProductosContext } from "../contexts/productosContext";
import { fetchCatalogData } from "../api/catalog";
import type { Producto } from "../types/types";

interface ProductosProviderProps {
  children: ReactNode;
}

// Comparte los productos y sus acciones de gestión.
export function ProductosProvider({ children }: ProductosProviderProps) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarProductos = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const { products } = await fetchCatalogData();
      setProductos(products);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los productos.");
      setProductos([]);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarProductos();
  }, [cargarProductos]);

  const value = useMemo(
    () => ({
      productos,
      cargando,
      error,
      recargarProductos: cargarProductos,
      agregarProducto(producto: Omit<Producto, "id" | "codigo">) {
        setProductos((actuales) => {
          const id = actuales.reduce(
            (mayorId, productoActual) => Math.max(mayorId, productoActual.id),
            0,
          ) + 1;

          return [
            ...actuales,
            {
              ...producto,
              id,
              codigo: `LOCAL-${String(id).padStart(3, "0")}`,
            },
          ];
        });
      },
      modificarProducto(productoId: number, cambios: Partial<Omit<Producto, "id" | "codigo">>) {
        setProductos((actuales) =>
          actuales.map((producto) =>
            producto.id === productoId
              ? { ...producto, ...cambios }
              : producto,
          ),
        );
      },
      cambiarEstadoProducto(productoId: number) {
        setProductos((actuales) =>
          actuales.map((producto) =>
            producto.id === productoId
              ? { ...producto, activo: !producto.activo }
              : producto,
          ),
        );
      },
    }),
    [productos, cargando, error, cargarProductos],
  );

  return (
    <ProductosContext.Provider value={value}>
      {children}
    </ProductosContext.Provider>
  );
}
