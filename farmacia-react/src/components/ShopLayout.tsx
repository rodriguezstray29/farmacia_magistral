import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
const logoFarmacia = "/ImaginesDesign/Logo.png";
import { useDemoAuth } from "./useDemoAuth";
import { useCart } from "./useCart";
import { buildWhatsAppUrl } from "../config/whatsapp";

// Muestra la navegacion y el contenido de la tienda.
function ShopLayout() {
  const { cantidad } = useCart();
  const { adminUser, clientUser } = useDemoAuth();
  const location = useLocation();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const isLoginPage = location.pathname === "/login" || location.pathname === "/registro";
  const whatsappUrl = buildWhatsAppUrl();
  const isAdminLogged = !!adminUser;
  const isClientLogged = !!clientUser;

  useEffect(() => {
    setMenuAbierto(false);
  }, [location.pathname]);

  return (
    <div>
      {!isLoginPage && (
        <>
          <div className="store-topbar">
            <div className="container store-topbar-content">
              <span>Farmacias Magistral</span>
              <Link to={isAdminLogged ? "/admin" : "/admin/login"}>
                {isAdminLogged ? "Panel de administración" : "Acceso de personal"}
              </Link>
            </div>
          </div>
          <header className="store-header">
            <div className="site-header container">
              <Link className="brand" to="/" aria-label="Farmacias Magistral, inicio">
                <img className="brand-logo" src={logoFarmacia} alt="" />
                <span>
                  Farmacias <span className="brand-accent">Magistral</span>
                </span>
              </Link>
              <div className="shop-header-actions">
                <NavLink
                  className="header-link"
                  to={isClientLogged ? "/cuenta" : isAdminLogged ? "/admin" : "/login"}
                >
                  {isClientLogged ? "Mi cuenta" : isAdminLogged ? "Administración" : "Iniciar sesión"}
                </NavLink>
                <Link
                  className="cart-trigger"
                  to="/carrito"
                  aria-label={`Carrito, ${cantidad} productos`}
                >
                  <span aria-hidden="true">🛒</span>
                  <span>Carrito</span>
                  <span className="cart-count" aria-live="polite">
                    {cantidad}
                  </span>
                </Link>
                <button
                  type="button"
                  className="mobile-nav-toggle"
                  aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
                  aria-expanded={menuAbierto}
                  aria-controls="main-nav-links"
                  onClick={() => setMenuAbierto((v) => !v)}
                >
                  <span aria-hidden="true">{menuAbierto ? "✕" : "☰"}</span>
                  <span className="mobile-nav-toggle-text">Menú</span>
                </button>
              </div>
            </div>
            <nav className="main-nav" aria-label="Navegación principal">
              <div id="main-nav-links" className={`nav-links container${menuAbierto ? " is-open" : ""}`}>
                <NavLink to="/" end>
                  Inicio
                </NavLink>
                <NavLink to="/catalogo">Catálogo</NavLink>
                <NavLink to="/cuenta">Mi cuenta</NavLink>
                <NavLink to="/promociones">Promociones</NavLink>
              </div>
            </nav>
          </header>
        </>
      )}

      <Outlet />

      {!isLoginPage && (
        <footer className="site-footer">
          <div className="footer-content container">
            <p>
              <strong>Farmacias Magistral</strong>
            </p>
            <p>
              Interfaz demostrativa. El acceso, stock, pedidos y pagos requieren
              conexión al backend.
            </p>
            <p>
              <a
                className="whatsapp-contact-link"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Abrir WhatsApp"
              >
                WhatsApp
              </a>
            </p>
          </div>
        </footer>
      )}
    </div>
  );
}

export default ShopLayout;
