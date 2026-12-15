import { Link } from "react-router-dom";
import type { Producto } from "../types/types";

interface ProductoCardProps {
  producto: Producto;
  onAgregarProducto: (producto: Producto) => void;
}

// Muestra una tarjeta con los datos del producto.
function ProductoCard({ producto, onAgregarProducto }: ProductoCardProps) {
  const detalle = [producto.concentracion, producto.presentacion]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="product-card">
      <div className="product-visual">
        {producto.imagenUrl && (
          <img src={producto.imagenUrl} alt={producto.nombre} />
        )}
        {producto.esEsencial && <span className="product-tag">Esencial</span>}
      </div>

      <div className="product-info">
        <p className="product-category">{producto.categoria}</p>
        <h3>
          <Link className="product-title-link" to={`/productos/${producto.id}`}>
            {producto.nombre}
          </Link>
        </h3>
        <p className="product-detail">
          {detalle || producto.descripcion || "Información no indicada"}
        </p>
        {producto.descripcion && (
          <p className="product-description">{producto.descripcion}</p>
        )}
        {producto.requiereReceta !== "No" && (
          <p className="product-detail">Receta: {producto.requiereReceta}</p>
        )}
        <p className="product-detail">
          {producto.stockActual > 0
            ? `Disponibles: ${producto.stockActual}`
            : producto.stockActual < 0
              ? "Disponibilidad a confirmar"
              : "Sin stock"}
        </p>

        <div className="product-footer">
          <span className="product-price">
            Bs {producto.precioVenta.toFixed(2)}
          </span>
          <button
            className="button-primary"
            type="button"
            onClick={() => onAgregarProducto(producto)}
            aria-label={`Agregar ${producto.nombre} al carrito`}
            disabled={producto.stockActual === 0}
          >
            {producto.stockActual === 0 ? "Sin stock" : "+ Agregar"}
          </button>
        </div>
      </div>
    </article>
  );
}

export default ProductoCard;
