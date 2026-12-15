import { Link } from "react-router-dom";
import { useCart } from "../../components/useCart";

// Muestra los productos agregados al carrito.
export function CarritoPage() {
  const { items, subtotal, cambiarCantidad, syncing, cartError, isServerCart } = useCart();

  return (
    <main className="container standard-page">
      <div className="page-heading">
        <p className="eyebrow">Tu compra</p>
        <h1>Carrito</h1>
        {isServerCart && <p className="section-description">Tu carrito está sincronizado con tu cuenta.</p>}
      </div>
      {cartError && <p className="form-status" role="alert">{cartError}</p>}
      {syncing && <p className="form-status" role="status">Actualizando carrito...</p>}
      {items.length === 0 ? (
        <section className="empty-panel">
          <p>Tu carrito está vacío.</p>
          <Link className="button-primary" to="/catalogo">Explorar catálogo</Link>
        </section>
      ) : (
        <div className="checkout-grid">
          <section className="surface-card">
            {items.map(({ producto, cantidad }) => (
              <article className="cart-line" key={producto.id}>
                <div>
                  <h2>{producto.nombre}</h2>
                  <p>
                    {producto.presentacion ?? "Presentación no indicada"}
                    {" · "}Bs {producto.precioVenta.toFixed(2)}
                  </p>
                </div>
                <div className="quantity-controls">
                  <button type="button" onClick={() => cambiarCantidad(producto.id, -1)} aria-label={`Quitar ${producto.nombre}`}>-</button>
                  <span>{cantidad}</span>
                  <button type="button" onClick={() => cambiarCantidad(producto.id, 1)} aria-label={`Agregar ${producto.nombre}`}>+</button>
                </div>
                <strong>Bs {(producto.precioVenta * cantidad).toFixed(2)}</strong>
              </article>
            ))}
          </section>
          <aside className="surface-card order-summary">
            <h2>Resumen</h2>
            <p><span>Subtotal</span><strong>Bs {subtotal.toFixed(2)}</strong></p>
            <p><span>Delivery</span><span>Se confirma al crear el pedido</span></p>
            <Link className="button-primary" to="/checkout">Continuar</Link>
            {!isServerCart && <p className="form-status" role="status">Debes iniciar sesión como cliente para finalizar el pedido.</p>}
          </aside>
        </div>
      )}
    </main>
  );
}
