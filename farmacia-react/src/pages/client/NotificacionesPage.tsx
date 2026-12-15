import { AvisoDemostracion } from "./shared";

// Muestra las notificaciones del cliente.
export function NotificacionesPage() {
  return (
    <main className="container standard-page">
      <div className="page-heading"><p className="eyebrow">Mi cuenta</p><h1>Notificaciones</h1></div>
      <AvisoDemostracion>Centro de notificaciones sin conexión al backend ni a WhatsApp.</AvisoDemostracion>
      <section className="surface-card account-orders">
        <h2>Mensajes</h2>
        <p>No tienes notificaciones cargadas.</p>
      </section>
    </main>
  );
}
