import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CartContext, type CartContextValue } from "../contexts/cartContext";
import { DemoAuthContext } from "../contexts/demoAuthContext";
import type { ItemCarrito, Producto } from "../types/types";
import { addCartItem, fetchCart, removeCartItem, updateCartItemQty, type CartResponse } from "../api/cart";
import { fetchPublicPrincipalBranch } from "../api/catalog";

interface CartProviderProps {
  children: ReactNode;
}

type LocalCartItem = ItemCarrito & { cartDetailId?: number };

function mapServerCart(response: CartResponse | null, currentProducts: Map<number, Producto>): LocalCartItem[] {
  if (!response?.items) return [];
  return response.items.map((item) => {
    const existing = currentProducts.get(Number(item.producto_id));
    const p = item.producto;
    const producto: Producto = existing ?? {
      id: Number(item.producto_id),
      codigo: String(p?.codigo ?? `PROD-${item.producto_id}`),
      categoriaId: 0,
      nombre: String(p?.nombre ?? "Producto"),
      categoria: "",
      marca: null,
      proveedorPrincipalId: null,
      laboratorio: null,
      registroSanitario: null,
      stockMinimo: 0,
      stockActual: 9999, // no forzar bloqueo en carrito ya creado; backend valida al pedir
      descripcion: null,
      presentacion: p?.presentacion ?? null,
      concentracion: null,
      unidadMedida: null,
      precioVenta: Number(p?.precio_venta ?? 0),
      requiereReceta: "No",
      esEsencial: false,
      activo: true,
      imagenUrl: p?.imagen_url ?? null,
    };
    // Si ya tenemos el producto del catálogo, conservamos sus datos (incluye stockActual real)
    const merged: Producto = existing ? { ...existing, precioVenta: Number(p?.precio_venta ?? existing.precioVenta) } : producto;
    return { producto: merged, cantidad: Number(item.cantidad), cartDetailId: Number(item.id) };
  });
}

// Comparte el estado y las acciones del carrito.
export function CartProvider({ children }: CartProviderProps) {
  // Lectura defensiva: evita romper toda la app si el provider se monta fuera de DemoAuthProvider.
  const auth = useContext(DemoAuthContext);
  const clientUser = auth?.clientUser ?? null;
  const [items, setItems] = useState<LocalCartItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [cartError, setCartError] = useState("");
  const principalBranchIdRef = useRef<number | null>(null);
  const itemsRef = useRef<LocalCartItem[]>([]);
  const mergedLocalRef = useRef(false);
  const wasCustomerRef = useRef(false);
  itemsRef.current = items;

  const isCustomer = !!clientUser && clientUser.type === "customer";

  const ensurePrincipalBranchId = useCallback(async () => {
    if (principalBranchIdRef.current) return principalBranchIdRef.current;
    const branch = await fetchPublicPrincipalBranch();
    if (!branch?.id) throw new Error("No hay una sucursal principal configurada para el catálogo.");
    principalBranchIdRef.current = Number(branch.id);
    return principalBranchIdRef.current;
  }, []);

  const refreshServerCart = useCallback(async () => {
    if (!isCustomer) return;
    setSyncing(true);
    setCartError("");
    try {
      const data = await fetchCart();
      const map = new Map<number, Producto>();
      for (const it of itemsRef.current) map.set(it.producto.id, it.producto);

      // Si el cliente tenía items locales antes de iniciar sesión, los subimos una vez al carrito del servidor.
      if (!mergedLocalRef.current) {
        mergedLocalRef.current = true;
        const localOnly = itemsRef.current.filter((i) => !i.cartDetailId);
        if ((!data || !data.items || data.items.length === 0) && localOnly.length > 0) {
          const sucursalId = await ensurePrincipalBranchId();
          for (const item of localOnly) {
            await addCartItem({ sucursal_id: sucursalId, producto_id: item.producto.id, cantidad: item.cantidad });
          }
          const merged = await fetchCart();
          setItems(mapServerCart(merged, map));
          return;
        }
      }

      setItems(mapServerCart(data, map));
    } catch (err) {
      setCartError(err instanceof Error ? err.message : "No se pudo cargar el carrito.");
    } finally {
      setSyncing(false);
    }
  }, [isCustomer, ensurePrincipalBranchId]);

  useEffect(() => {
    if (isCustomer) {
      void refreshServerCart();
    } else {
      // No borramos carrito local al navegar; pero si era cliente y salió, limpiamos.
      // Mantener simple: si no hay cliente autenticado, conservar solo estado local actual.
    }
  }, [isCustomer, refreshServerCart]);

  // Al cerrar sesión cliente, limpiar carrito local para evitar mezclar sesiones.
  useEffect(() => {
    if (!isCustomer) {
      if (wasCustomerRef.current) {
        // Al cerrar sesión de cliente, vaciar carrito local para evitar mezclar sesiones.
        setItems([]);
        setCartError("");
      } else {
        // Usuario no autenticado: conservar carrito local, pero sin IDs de servidor.
        setItems((prev) =>
          prev.some((item) => item.cartDetailId)
            ? prev.map(({ cartDetailId, ...rest }) => rest)
            : prev,
        );
      }
      mergedLocalRef.current = false;
      wasCustomerRef.current = false;
      return;
    }
    wasCustomerRef.current = true;
  }, [isCustomer]);

  const value = useMemo<CartContextValue>(() => {
    const cantidad = items.reduce((total, item) => total + item.cantidad, 0);
    const subtotal = items.reduce(
      (total, item) => total + item.producto.precioVenta * item.cantidad,
      0,
    );

    return {
      items,
      cantidad,
      subtotal,
      syncing,
      cartError,
      refresh: refreshServerCart,
      isServerCart: isCustomer,
      getPrincipalBranchId: ensurePrincipalBranchId,
      agregar(producto) {
        if (isCustomer) {
          void (async () => {
            setCartError("");
            try {
              const sucursalId = await ensurePrincipalBranchId();
              await addCartItem({ sucursal_id: sucursalId, producto_id: producto.id, cantidad: 1 });
              await refreshServerCart();
            } catch (err) {
              setCartError(err instanceof Error ? err.message : "No se pudo agregar al carrito.");
            }
          })();
          return;
        }

        setItems((itemsActuales) => {
          const stockDisponible = Math.max(0, Number(producto.stockActual ?? 0));
          if (stockDisponible <= 0) return itemsActuales;
          const itemExistente = itemsActuales.find((item) => item.producto.id === producto.id);
          if (itemExistente) {
            return itemsActuales.map((item) => {
              if (item.producto.id !== producto.id) return item;
              const limite = Math.max(0, Number(item.producto.stockActual ?? stockDisponible));
              return { ...item, cantidad: Math.min(item.cantidad + 1, limite) };
            });
          }
          return [...itemsActuales, { producto, cantidad: 1 }];
        });
      },
      cambiarCantidad(productoId, cambio) {
        if (isCustomer) {
          void (async () => {
            setCartError("");
            const current = itemsRef.current.find((i) => i.producto.id === productoId);
            if (!current?.cartDetailId) return;
            const next = current.cantidad + cambio;
            try {
              if (next <= 0) {
                await removeCartItem(current.cartDetailId);
              } else {
                await updateCartItemQty(current.cartDetailId, next);
              }
              await refreshServerCart();
            } catch (err) {
              setCartError(err instanceof Error ? err.message : "No se pudo actualizar el carrito.");
            }
          })();
          return;
        }

        setItems((itemsActuales) =>
          itemsActuales
            .map((item) => {
              if (item.producto.id !== productoId) return item;
              const limite = Math.max(0, Number(item.producto.stockActual ?? 0));
              const siguiente = item.cantidad + cambio;
              return { ...item, cantidad: Math.min(siguiente, limite) };
            })
            .filter((item) => item.cantidad > 0),
        );
      },
      vaciar() {
        if (isCustomer) {
          void (async () => {
            setCartError("");
            try {
              const current = itemsRef.current;
              for (const item of current) {
                if (item.cartDetailId) await removeCartItem(item.cartDetailId);
              }
              await refreshServerCart();
            } catch (err) {
              setCartError(err instanceof Error ? err.message : "No se pudo vaciar el carrito.");
            }
          })();
          return;
        }
        setItems([]);
      },
    };
  }, [items, isCustomer, ensurePrincipalBranchId, refreshServerCart, syncing, cartError]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
