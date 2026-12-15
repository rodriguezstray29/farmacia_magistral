import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import AdminLayout from "./components/AdminLayout";
import { CartProvider } from "./components/CartContext";
import { ProductosProvider } from "./components/ProductosProvider";
import RequireDemoRole from "./components/RequireDemoRole";
import ShopLayout from "./components/ShopLayout";
import { DemoAuthProvider } from "./components/DemoAuthProvider";
import {
  AdminAuditoriaPage,
  AdminCategoriasPage,
  AdminClientesPage,
  AdminComprasPage,
  AdminDashboardPage,
  AdminDeliveryPage,
  AdminInventarioPage,
  AdminInventarioStatsPage,
  AdminLoginPage,
  AdminNotificacionesPage,
  AdminPedidosPage,
  AdminPromocionesPage,
  AdminProductosPage,
  AdminUsuariosPage,
  AdminVentasPage,
  NotFoundPage,
  ReportesPage,
} from "./pages/admin";
import {
  CarritoPage,
  CatalogoPage,
  CheckoutPage,
  CuentaPage,
  DireccionesPage,
  InicioPage,
  InicioSesionPage,
  NotificacionesPage,
  PedidosPage,
  PedidoDetallePage,
  PuntosPage,
  ProductoDetallePage,
  PromocionesPage,
  RecuperarContrasenaPage,
  RegistroPage,
} from "./pages/client";
import "./App.css";

// Reinicia la posici?n al cambiar de ruta.
function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const elemento = hash ? document.getElementById(hash.slice(1)) : null;
    if (elemento) {
      elemento.scrollIntoView({ behavior: "instant", block: "start" });
      return;
    }

    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);

  return null;
}

// Configura los proveedores y las rutas principales.
function App() {
  return (
    <DemoAuthProvider>
      <CartProvider>
        <ProductosProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route element={<ShopLayout />}>
                <Route index element={<InicioPage />} />
                <Route path="catalogo" element={<CatalogoPage />} />
                <Route path="login" element={<InicioSesionPage />} />
                <Route path="registro" element={<RegistroPage />} />
                <Route
                  path="recuperar-contrasena"
                  element={<RecuperarContrasenaPage />}
                />
                <Route path="productos/:id" element={<ProductoDetallePage />} />
                <Route path="carrito" element={<CarritoPage />} />
                <Route path="checkout" element={<CheckoutPage />} />
                <Route
                  path="cuenta"
                  element={
                    <RequireDemoRole role="client">
                      <CuentaPage />
                    </RequireDemoRole>
                  }
                />
                <Route
                  path="cuenta/direcciones"
                  element={
                    <RequireDemoRole role="client">
                      <DireccionesPage />
                    </RequireDemoRole>
                  }
                />
                <Route
                  path="cuenta/pedidos"
                  element={
                    <RequireDemoRole role="client">
                      <PedidosPage />
                    </RequireDemoRole>
                  }
                />
                <Route
                  path="cuenta/puntos"
                  element={
                    <RequireDemoRole role="client">
                      <PuntosPage />
                    </RequireDemoRole>
                  }
                />
                <Route
                  path="cuenta/notificaciones"
                  element={
                    <RequireDemoRole role="client">
                      <NotificacionesPage />
                    </RequireDemoRole>
                  }
                />
                <Route path="promociones" element={<PromocionesPage />} />
                <Route
                  path="pedidos/:codigo"
                  element={
                    <RequireDemoRole role="client">
                      <PedidoDetallePage />
                    </RequireDemoRole>
                  }
                />
              </Route>

              <Route path="admin/login" element={<AdminLoginPage />} />
              <Route
                path="admin"
                element={
                  <RequireDemoRole role="administrator">
                    <AdminLayout />
                  </RequireDemoRole>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route path="productos" element={<AdminProductosPage />} />
                <Route path="categorias" element={<AdminCategoriasPage />} />
                <Route path="inventario" element={<AdminInventarioPage />} />
                <Route path="inventario/estadisticas" element={<AdminInventarioStatsPage />} />
                <Route path="compras" element={<AdminComprasPage />} />
                <Route path="pedidos" element={<AdminPedidosPage />} />
                <Route path="delivery" element={<AdminDeliveryPage />} />
                <Route path="ventas" element={<AdminVentasPage />} />
                <Route path="clientes" element={<AdminClientesPage />} />
                <Route path="usuarios" element={<AdminUsuariosPage />} />
                <Route path="promociones" element={<AdminPromocionesPage />} />
                <Route
                  path="notificaciones"
                  element={<AdminNotificacionesPage />}
                />
                <Route path="auditoria" element={<AdminAuditoriaPage />} />
                <Route path="reportes" element={<ReportesPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ProductosProvider>
      </CartProvider>
    </DemoAuthProvider>
  );
}

export default App;
