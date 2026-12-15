import { useMemo, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useDemoAuth } from "./useDemoAuth";

const navItems = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/productos", label: "Productos" },
  { to: "/admin/categorias", label: "Categorías" },
  { to: "/admin/inventario", label: "Inventario" },
  { to: "/admin/compras", label: "Compras" },
  { to: "/admin/pedidos", label: "Pedidos" },
  { to: "/admin/delivery", label: "Delivery" },
  { to: "/admin/ventas", label: "Ventas y comprobantes" },
  { to: "/admin/clientes", label: "Clientes" },
  { to: "/admin/usuarios", label: "Usuarios" },
  { to: "/admin/promociones", label: "Promociones" },
  { to: "/admin/notificaciones", label: "Notificaciones" },
  { to: "/admin/auditoria", label: "Auditoría" },
  { to: "/admin/reportes", label: "Reportes" },
];

// Muestra la navegacion y el contenido del panel de administracion.
function AdminLayout() {
  const navigate = useNavigate();
  const { logout } = useDemoAuth();
  const [busqueda, setBusqueda] = useState("");

  const filteredNav = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return navItems;
    return navItems.filter((item) => item.label.toLowerCase().includes(q));
  }, [busqueda]);

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div>
          <p className="eyebrow">Panel administrativo</p>
          <h2 className="admin-brand">Farmacia Magistral</h2>
        </div>
        <label className="admin-search-field">
          <span>Buscar módulo</span>
          <input
            type="search"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            placeholder="Ej. productos"
          />
        </label>
        <nav className="admin-nav" aria-label="Módulos administrativos">
          {filteredNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive ? "admin-nav-link active" : "admin-nav-link"
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <button className="button-secondary" type="button" onClick={() => navigate("/")}>
            Ver tienda
          </button>
          <button className="button-secondary" type="button" onClick={() => void logout("administrator")}>
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;
