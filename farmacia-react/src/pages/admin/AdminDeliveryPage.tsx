import { deliveryZones } from "../../data/deliveryZones";

// Muestra las zonas disponibles para el servicio de delivery.
export function AdminDeliveryPage() {
  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Delivery</h1>
          <p>Consulta las zonas habilitadas para la entrega de pedidos.</p>
        </div>
      </div>
      <section className="admin-card">
        <div className="admin-card-heading">
          <div>
            <h2>Cobertura disponible</h2>
            <p>El delivery se ofrece actualmente en estas zonas:</p>
          </div>
        </div>
        <ul className="readiness-list">
          {deliveryZones.map((zone) => (
            <li key={zone.value}>
              <span className="readiness-dot demo" />
              {zone.label}
            </li>
          ))}
        </ul>
        <p className="admin-disclaimer">
          El servicio de retiro está disponible en la única sucursal de la farmacia.
        </p>
      </section>
    </div>
  );
}
