import { AvisoDemostracion, PromocionesCarrusel } from "./shared";

// Muestra las promociones disponibles.
export function PromocionesPage() {
  return (
    <main className="container standard-page">
      <div className="page-heading">
        <p className="eyebrow">Ofertas</p>
        <h1>Promociones</h1>
      </div>
      <AvisoDemostracion>
        Las promociones y códigos aún no están conectados a la base de datos.
      </AvisoDemostracion>
      <PromocionesCarrusel />
    </main>
  );
}
