import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDemoAuth } from "../../components/useDemoAuth";
import { fetchOrders, type Order } from "../../api/orders";
import { AvisoDemostracion } from "./shared";

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

// Muestra el resumen de la cuenta del cliente.
export function CuentaPage() {
  const navigate = useNavigate();
  const { logout, clientUser } = useDemoAuth();
  const user = clientUser;
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");

  useEffect(() => {
    if (!clientUser) {
      setRecentOrders([]);
      return;
    }
    let active = true;
    setOrdersLoading(true);
    setOrdersError("");
    fetchOrders()
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setRecentOrders(list.slice(0, 3));
      })
      .catch((err) => {
        if (!active) return;
        setOrdersError(err instanceof Error ? err.message : "No se pudieron cargar tus pedidos.");
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [clientUser]);

  // Cierra la sesion del cliente.
  async function cerrarSesion() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <main className="container standard-page">
      <div className="page-heading account-page-heading">
        <div><p className="eyebrow">Perfil de cliente</p><h1>Mi cuenta</h1></div>
        <button className="button-secondary" type="button" onClick={cerrarSesion}>
          Cerrar sesión
        </button>
      </div>
      <AvisoDemostracion>Algunos datos del perfil todavía son de ejemplo hasta conectar el módulo de clientes.</AvisoDemostracion>
      <div className="account-grid">
        <section className="surface-card">
          <h2>Datos del cliente</h2>
          <p>Usuario/CI: {user?.username ?? "Sesión activa"}</p>
          <p>ID de cuenta: {user?.sub ?? "-"}</p>
          <p>Teléfono y correo: Pendiente de integrar con el backend.</p>
        </section>
        <section className="surface-card">
          <h2>Direcciones</h2>
          <p>Las direcciones se cargarán desde tu cuenta al conectar el backend.</p>
          <Link className="text-link" to="/cuenta/direcciones">Administrar direcciones</Link>
        </section>
      </div>
      <section className="surface-card account-orders">
        <h2>Pedidos recientes</h2>
        {!clientUser ? (
          <p>Inicia sesión como cliente para ver tus pedidos.</p>
        ) : ordersLoading ? (
          <p>Cargando pedidos...</p>
        ) : ordersError ? (
          <p className="form-status error">{ordersError}</p>
        ) : recentOrders.length === 0 ? (
          <p>No tienes pedidos registrados todavía.</p>
        ) : (
          recentOrders.map((order) => (
            <p key={order.id}>
              <Link className="text-link" to={`/pedidos/${encodeURIComponent(order.codigo_pedido)}`}>
                {order.codigo_pedido}
              </Link>{" "}
              · {formatStatus(order.estado)} · Bs {Number(order.total ?? 0).toFixed(2)}
            </p>
          ))
        )}
        <Link to="/cuenta/pedidos" className="text-link">Ver todos los pedidos</Link>
      </section>
      <div className="account-shortcuts">
        <Link className="text-link" to="/cuenta/puntos">Consultar puntos →</Link>
        <Link className="text-link" to="/cuenta/notificaciones">Ver notificaciones →</Link>
      </div>
    </main>
  );
}
