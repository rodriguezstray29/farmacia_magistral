import { AvisoDemostracion } from "./shared";

// Muestra el resumen de puntos del cliente.
export function PuntosPage() {
  return (
    <main className="container standard-page">
      <div className="page-heading"><p className="eyebrow">Fidelización</p><h1>Mis puntos</h1></div>
      <section className="surface-card points-balance">
        <p>Saldo de puntos de demostración</p>
        <strong>0 puntos</strong>
        <AvisoDemostracion>El saldo real se calculará desde points_transactions al autenticar la cuenta.</AvisoDemostracion>
      </section>
      <section className="surface-card account-orders">
        <h2>Movimientos</h2>
        <p>No hay movimientos reales cargados.</p>
      </section>
    </main>
  );
}
