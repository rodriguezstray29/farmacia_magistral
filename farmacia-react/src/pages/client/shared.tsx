// Muestra un aviso sobre el estado de demostraci?n.
export function AvisoDemostracion({ children }: { children: string }) {
  return (
    <p className="demo-notice" role="note">
      {children}
    </p>
  );
}

// Muestra el espacio disponible para promociones.
export function PromocionesCarrusel() {
  return (
    <section
      className="promotions-section"
      aria-labelledby="promotions-title"
    >
      <div className="promotions-heading">
        <div>
          <p className="eyebrow">Ofertas</p>
          <h2 id="promotions-title">Promociones de la farmacia</h2>
        </div>
        <span className="promotion-status">Sin promociones vigentes</span>
      </div>
      <div className="promotion-carousel-empty" role="status">
        <div>
          <span className="promotion-empty-label">Próximamente</span>
          <h3>Aquí aparecerán las ofertas disponibles</h3>
          <p>
            El carrusel se habilitará cuando haya promociones reales cargadas.
            No hay descuentos ni códigos válidos por ahora.
          </p>
        </div>
        <div className="promotion-empty-visual" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    </section>
  );
}
