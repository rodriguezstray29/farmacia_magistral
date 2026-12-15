import { useState, type FormEvent } from "react";
import { AvisoDemostracion } from "./shared";

// Muestra las direcciones del cliente.
export function DireccionesPage() {
  const [direcciones, setDirecciones] = useState<string[]>([]);
  const [mensaje, setMensaje] = useState("");

  // Agrega una direcci?n a la lista local.
  function agregarDireccion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const direccion = String(formData.get("direccion") ?? "").trim();
    if (!direccion) {
      return;
    }

    setDirecciones((actuales) => [...actuales, direccion]);
    setMensaje("Dirección agregada solo en esta vista; no se guardó en la base.");
    event.currentTarget.reset();
  }

  return (
    <main className="container standard-page">
      <div className="page-heading"><p className="eyebrow">Mi cuenta</p><h1>Direcciones</h1></div>
      <AvisoDemostracion>La cuenta de cliente no está autenticada. No uses una dirección real.</AvisoDemostracion>
      <div className="account-grid">
        <section className="surface-card">
          <h2>Mis direcciones (locales)</h2>
          {direcciones.length === 0 ? <p>Aún no agregas una dirección de demostración.</p> : (
            <ul>{direcciones.map((direccion, index) => <li key={`${direccion}-${index}`}>{direccion}</li>)}</ul>
          )}
        </section>
        <form className="surface-card data-form" onSubmit={agregarDireccion}>
          <h2>Agregar dirección</h2>
          <label>Alias<input name="alias" placeholder="Casa, trabajo..." /></label>
          <label>Dirección<input name="direccion" required /></label>
          <label>Referencia<input name="referencia" /></label>
          {mensaje && <p className="form-status" role="status">{mensaje}</p>}
          <button className="button-primary" type="submit">Añadir temporalmente</button>
        </form>
      </div>
    </main>
  );
}
