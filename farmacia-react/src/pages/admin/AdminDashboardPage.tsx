import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCategories } from "../../api/catalog";
import { fetchLowStockAlerts, fetchPendingOrders } from "../../api/reports";
import { useProductos } from "../../components/useProductos";

// Muestra el resumen de la administracion.
export function AdminDashboardPage() {
  const { productos, cargando: cargandoProductos } = useProductos();
  const [categoriasActivasCount, setCategoriasActivasCount] = useState<number | null>(null);
  const [pedidosPendientesCount, setPedidosPendientesCount] = useState<number | null>(null);
  const [alertasStockCount, setAlertasStockCount] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;

    void fetchCategories()
      .then((rows) => {
        if (!mounted) return;
        const activas = Array.isArray(rows) ? rows.filter((categoria) => categoria.activo).length : 0;
        setCategoriasActivasCount(activas);
      })
      .catch(() => {
        if (mounted) setCategoriasActivasCount(null);
      });

    void fetchPendingOrders()
      .then((rows) => {
        if (mounted) setPedidosPendientesCount(Array.isArray(rows) ? rows.length : 0);
      })
      .catch(() => {
        if (mounted) setPedidosPendientesCount(null);
      });

    void fetchLowStockAlerts()
      .then((rows) => {
        if (mounted) setAlertasStockCount(Array.isArray(rows) ? rows.length : 0);
      })
      .catch(() => {
        if (mounted) setAlertasStockCount(null);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const productosActivosCount = cargandoProductos
    ? null
    : productos.filter((producto) => producto.activo).length;

  return (
    <div className="admin-dashboard">
      <section className="admin-hero" aria-labelledby="admin-hero-title">
        <div className="admin-hero-content">
          <p className="eyebrow">Farmacia Magistral - Administración</p>
          <h1 id="admin-hero-title">Panel de administración</h1>
          <p className="admin-hero-copy">
            Accesos rápidos a los módulos principales. Gestiona productos,
            inventario, pedidos, ventas y más desde un solo lugar.
          </p>
          <div className="admin-hero-actions">
            <Link className="button-primary" to="/admin/productos">
              Administrar productos
            </Link>
            <Link className="hero-secondary-link" to="/admin/reportes">
              Ver reportes
            </Link>
          </div>
        </div>
      </section>

      <div className="admin-stat-grid">
        <article className="admin-stat-card">
          <span>Productos activos</span>
          <strong>{productosActivosCount ?? "—"}</strong>
          <small>{productosActivosCount === null ? "cargando / no disponible" : "en el catálogo"}</small>
        </article>
        <article className="admin-stat-card">
          <span>Categorías activas</span>
          <strong>{categoriasActivasCount ?? "—"}</strong>
          <small>{categoriasActivasCount === null ? "no disponible" : "registradas en el sistema"}</small>
        </article>
        <article className="admin-stat-card">
          <span>Pedidos pendientes</span>
          <strong>{pedidosPendientesCount ?? "—"}</strong>
          <small>{pedidosPendientesCount === null ? "no disponible" : "según reporte actual"}</small>
        </article>
        <article className="admin-stat-card">
          <span>Alertas de stock</span>
          <strong>{alertasStockCount ?? "—"}</strong>
          <small>{alertasStockCount === null ? "no disponible" : "productos con stock mínimo"}</small>
        </article>
      </div>

      <div className="admin-dashboard-grid">
        <section className="admin-card">
          <div className="admin-card-heading">
            <div>
              <p className="eyebrow">Operaciones</p>
              <h2>Acceso rápido</h2>
              <p>Módulos de trabajo más utilizados.</p>
            </div>
          </div>
          <div className="quick-links">
            <Link to="/admin/productos">
              Administrar productos <span>→</span>
            </Link>
            <Link to="/admin/categorias">
              Ver categorías <span>→</span>
            </Link>
            <Link to="/admin/pedidos">
              Revisar pedidos <span>→</span>
            </Link>
            <Link to="/admin/ventas">
              Consultar ventas <span>→</span>
            </Link>
            <Link to="/admin/inventario">
              Consultar inventario <span>→</span>
            </Link>
            <Link to="/admin/compras">
              Registrar compras <span>→</span>
            </Link>
            <Link to="/admin/reportes">
              Ver reportes <span>→</span>
            </Link>
          </div>
        </section>
        <section className="admin-card">
          <div className="admin-card-heading">
            <div>
              <p className="eyebrow">Módulos</p>
              <h2>Áreas del sistema</h2>
              <p>Accesos administrativos disponibles.</p>
            </div>
          </div>
          <ul className="readiness-list">
            <li>
              <span className="readiness-dot demo" />
              Catálogo: productos, categorías y proveedores
            </li>
            <li>
              <span className="readiness-dot demo" />
              Operación: compras, pedidos, inventario y ventas
            </li>
            <li>
              <span className="readiness-dot demo" />
              Acceso: clientes, usuarios, roles y permisos
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
