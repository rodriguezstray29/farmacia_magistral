import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDemoAuth } from "../../components/useDemoAuth";
import { fetchOrders, type Order } from "../../api/orders";

function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("es-BO");
}

function formatDelivery(tipo: string) {
  return tipo === "DELIVERY" ? "Delivery" : "Retiro en sucursal";
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

// Muestra los pedidos reales del cliente autenticado.
export function PedidosPage() {
  const { clientUser } = useDemoAuth();
  const clientIsAuthenticated = !!clientUser;
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!clientIsAuthenticated || !clientUser) {
      setOrders([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    fetchOrders()
      .then((data) => {
        if (!active) return;
        setOrders(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "No se pudieron cargar tus pedidos.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [clientIsAuthenticated, clientUser]);

  return (
    <main className="container standard-page">
      <div className="page-heading">
        <p className="eyebrow">Mi cuenta</p>
        <h1>Mis pedidos</h1>
      </div>

      {!clientIsAuthenticated ? (
        <section className="surface-card account-orders">
          <p>Inicia sesión como cliente para ver tus pedidos reales.</p>
          <Link className="text-link" to="/iniciar-sesion">Iniciar sesión</Link>
        </section>
      ) : (
        <section className="surface-card account-orders">
          {loading && <p>Cargando pedidos...</p>}
          {!loading && error && <p className="form-status error">{error}</p>}
          {!loading && !error && orders.length === 0 && (
            <p>Aún no tienes pedidos registrados.</p>
          )}
          {!loading && !error && orders.map((order) => (
            <div className="cart-line" key={order.id}>
              <div>
                <h2>{order.codigo_pedido}</h2>
                <p>{formatDelivery(order.tipo_entrega)} · {formatDate(order.fecha_pedido)}</p>
                <p><strong>Total:</strong> Bs {Number(order.total ?? 0).toFixed(2)}</p>
              </div>
              <span className="status-pill">{formatStatus(order.estado)}</span>
              <Link className="text-link" to={`/pedidos/${encodeURIComponent(order.codigo_pedido)}`}>
                Ver detalle
              </Link>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
