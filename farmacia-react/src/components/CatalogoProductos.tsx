import type { Producto } from "../types/types";
import ProductoCard from "./ProductoCard";

interface CatalogoProductosProps {
  productos: Producto[];
  onAgregarProducto: (producto: Producto) => void;
}

// Muestra la lista de productos del catalogo.
function CatalogoProductos({
  productos,
  onAgregarProducto,
}: CatalogoProductosProps) {
  if (productos.length === 0) {
    return (
      <div className="empty-results">
        No encontramos productos con esos criterios. Prueba otra búsqueda o
        categoría.
      </div>
    );
  }

  return (
    <div className="product-grid">
      {productos.map((producto) => (
        <ProductoCard
          key={producto.id}
          producto={producto}
          onAgregarProducto={onAgregarProducto}
        />
      ))}
    </div>
  );
}

export default CatalogoProductos;
