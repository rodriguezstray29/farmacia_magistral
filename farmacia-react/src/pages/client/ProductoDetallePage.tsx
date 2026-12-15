import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCart } from "../../components/useCart";
import { useProductos } from "../../components/useProductos";
import { fetchProductById } from "../../api/catalog";
import type { Producto } from "../../types/types";
import { AvisoDemostracion } from "./shared";

// Muestra los detalles y acciones de un producto.
export function ProductoDetallePage() {
  const { id } = useParams();
  const { productos } = useProductos();
  const { agregar, cartError, syncing } = useCart();
  const productoLocal = productos.find(
    (item) => item.id === Number(id) && item.activo,
  );
  const [productoRemoto, setProductoRemoto] = useState<Producto | null>(null);
  const [cargando, setCargando] = useState(!productoLocal);
  const [error, setError] = useState("");

  useEffect(() => {
    const productoId = Number(id);
    if (!Number.isFinite(productoId) || productoId <= 0) {
      setError("Producto no encontrado.");
      setCargando(false);
      return;
    }
    let activo = true;
    setCargando(!productoLocal);
    setError("");
    fetchProductById(productoId)
      .then((data) => {
        if (activo) setProductoRemoto(data);
      })
      .catch((err) => {
        if (activo && !productoLocal) {
          setError(err instanceof Error ? err.message : "No se pudo cargar el producto.");
        }
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [id, productoLocal]);

  const producto = productoRemoto ?? productoLocal;

  if (cargando && !producto) {
    return <main className="container"><p>Cargando producto...</p></main>;
  }

  if (!producto) {
    return <main className="container"><h1>Producto no encontrado</h1>{error && <p>{error}</p>}<Link to="/catalogo">Volver al catálogo</Link></main>;
  }

  return (
    <main className="container detail-page">
      <Link to="/catalogo" className="text-link">← Volver al catálogo</Link>
      <article className="detail-card">
        <div className="detail-visual">
          {producto.imagenUrl && (
            <img src={producto.imagenUrl} alt={producto.nombre} />
          )}
        </div>
        <div>
          <p className="eyebrow">{producto.categoria}</p>
          <h1>{producto.nombre}</h1>
          {producto.descripcion && (
            <p className="section-description">{producto.descripcion}</p>
          )}
          <dl className="detail-list">
            <div><dt>Presentación</dt><dd>{producto.presentacion ?? "No indicada"}</dd></div>
            <div><dt>Concentración</dt><dd>{producto.concentracion ?? "No indicada"}</dd></div>
            {producto.laboratorio && (
              <div><dt>Laboratorio</dt><dd>{producto.laboratorio}</dd></div>
            )}
            {producto.registroSanitario && (
              <div><dt>Registro sanitario</dt><dd>{producto.registroSanitario}</dd></div>
            )}
            <div><dt>Receta</dt><dd>{producto.requiereReceta}</dd></div>
            <div>
              <dt>Stock</dt>
              <dd>
                {producto.stockActual > 0
                  ? producto.stockActual
                  : producto.stockActual < 0
                    ? "Disponibilidad a confirmar"
                    : "0 (sin stock)"}
              </dd>
            </div>
          </dl>
          <p className="detail-price">Bs {producto.precioVenta.toFixed(2)}</p>
          <button
            className="button-primary"
            type="button"
            onClick={() => agregar(producto)}
            disabled={producto.stockActual === 0 || syncing}
          >
            {producto.stockActual === 0 ? "Sin stock" : syncing ? "Agregando..." : "Agregar al carrito"}
          </button>
          {cartError && <p className="form-status error" role="alert">{cartError}</p>}
          <AvisoDemostracion>La disponibilidad final de stock se confirma al procesar el pedido.</AvisoDemostracion>
        </div>
      </article>
    </main>
  );
}
