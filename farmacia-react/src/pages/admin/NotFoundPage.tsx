import { Link } from "react-router-dom";

// Muestra un aviso para rutas inexistentes.
export function NotFoundPage() {
  return (
    <main className="container standard-page">
      <section className="empty-panel">
        <p className="eyebrow">404</p>
        <h1>Página no encontrada</h1>
        <p>La dirección no coincide con una sección disponible.</p>
        <Link className="button-primary" to="/">Volver al inicio</Link>
      </section>
    </main>
  );
}
