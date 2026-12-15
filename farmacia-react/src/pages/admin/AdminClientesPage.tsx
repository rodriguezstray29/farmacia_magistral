import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  activateCustomer,
  createCustomer,
  deactivateCustomer,
  fetchCustomers,
  updateCustomer,
  type CustomerPayload,
  type CustomerRecord,
} from "../../api/customers";

type FormState = {
  ci: string;
  nombre_completo: string;
  correo_electronico: string;
  telefono: string;
  activo: boolean;
  acepta_notificaciones: boolean;
};

const emptyForm: FormState = {
  ci: "",
  nombre_completo: "",
  correo_electronico: "",
  telefono: "",
  activo: true,
  acepta_notificaciones: true,
};

function formatFecha(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("es-BO", { year: "numeric", month: "2-digit", day: "2-digit" });
}

function toPayload(form: FormState): CustomerPayload {
  return {
    ci: form.ci.trim(),
    nombre_completo: form.nombre_completo.trim(),
    correo_electronico: form.correo_electronico.trim() || undefined,
    telefono: form.telefono.trim(),
    activo: form.activo,
    acepta_notificaciones: form.acepta_notificaciones,
  };
}

export function AdminClientesPage() {
  const [clientes, setClientes] = useState<CustomerRecord[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const data = await fetchCustomers();
      setClientes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los clientes.");
      setClientes([]);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const clientesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return clientes;
    return clientes.filter((c) =>
      [c.ci, c.nombre_completo, c.correo_electronico ?? "", c.telefono, c.activo ? "activo" : "inactivo"]
        .some((value) => value.toLowerCase().includes(q)),
    );
  }, [clientes, busqueda]);

  function iniciarEdicion(cliente: CustomerRecord) {
    setEditingId(cliente.id);
    setMensaje("");
    setError("");
    setForm({
      ci: cliente.ci,
      nombre_completo: cliente.nombre_completo,
      correo_electronico: cliente.correo_electronico ?? "",
      telefono: cliente.telefono,
      activo: cliente.activo,
      acepta_notificaciones: cliente.acepta_notificaciones,
    });
  }

  function cancelarEdicion() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function manejarSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMensaje("");

    const payload = toPayload(form);
    if (!payload.ci || !payload.nombre_completo || !payload.telefono) {
      setError("CI, nombre completo y teléfono son obligatorios.");
      return;
    }

    setGuardando(true);
    try {
      if (editingId === null) {
        await createCustomer(payload);
        setMensaje("Cliente registrado correctamente.");
      } else {
        await updateCustomer(editingId, payload);
        setMensaje("Cliente actualizado correctamente.");
      }
      cancelarEdicion();
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el cliente.");
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(cliente: CustomerRecord) {
    setError("");
    setMensaje("");
    try {
      if (cliente.activo) {
        await deactivateCustomer(cliente.id);
        setMensaje(`Cliente ${cliente.nombre_completo} desactivado.`);
      } else {
        await activateCustomer(cliente.id);
        setMensaje(`Cliente ${cliente.nombre_completo} reactivado.`);
      }
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el estado del cliente.");
    }
  }

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Gestión comercial</p>
          <h1>Clientes</h1>
          <p>Consulta y administra clientes registrados en el sistema.</p>
        </div>
        <div className="admin-action-group">
          <button className="button-secondary" type="button" onClick={() => void cargar()} disabled={cargando}>
            {cargando ? "Actualizando..." : "Actualizar"}
          </button>
        </div>
      </div>

      <section className="admin-card" style={{ marginBottom: "1rem" }}>
        <div className="admin-card-heading">
          <div>
            <h2>{editingId === null ? "Registrar cliente" : `Editar cliente #${editingId}`}</h2>
            <p>
              {editingId === null
                ? "Registro administrativo (sin contraseña). El cliente podrá usar el registro público si necesita acceso."
                : "Modifica los datos del cliente seleccionado."}
            </p>
          </div>
        </div>

        <form className="admin-form-grid" onSubmit={manejarSubmit}>
          <label>
            CI *
            <input
              value={form.ci}
              onChange={(e) => setForm((prev) => ({ ...prev, ci: e.target.value }))}
              required
              minLength={5}
              maxLength={30}
            />
          </label>
          <label>
            Nombre completo *
            <input
              value={form.nombre_completo}
              onChange={(e) => setForm((prev) => ({ ...prev, nombre_completo: e.target.value }))}
              required
              minLength={2}
              maxLength={150}
            />
          </label>
          <label>
            Correo electrónico
            <input
              type="email"
              value={form.correo_electronico}
              onChange={(e) => setForm((prev) => ({ ...prev, correo_electronico: e.target.value }))}
              maxLength={150}
            />
          </label>
          <label>
            Teléfono *
            <input
              value={form.telefono}
              onChange={(e) => setForm((prev) => ({ ...prev, telefono: e.target.value }))}
              required
              minLength={6}
              maxLength={30}
            />
          </label>
          <label className="admin-checkbox-field">
            <input
              type="checkbox"
              checked={form.activo}
              onChange={(e) => setForm((prev) => ({ ...prev, activo: e.target.checked }))}
            />
            Activo
          </label>
          <label className="admin-checkbox-field">
            <input
              type="checkbox"
              checked={form.acepta_notificaciones}
              onChange={(e) => setForm((prev) => ({ ...prev, acepta_notificaciones: e.target.checked }))}
            />
            Acepta notificaciones
          </label>

          <div className="admin-action-group" style={{ alignItems: "end" }}>
            <button className="button-primary" type="submit" disabled={guardando}>
              {guardando ? "Guardando..." : editingId === null ? "Registrar cliente" : "Guardar cambios"}
            </button>
            {editingId !== null && (
              <button className="button-secondary" type="button" onClick={cancelarEdicion} disabled={guardando}>
                Cancelar edición
              </button>
            )}
          </div>
        </form>

        {mensaje && <p className="form-status" role="status">{mensaje}</p>}
        {error && <p className="form-status" role="alert">{error}</p>}
      </section>

      <section className="admin-card">
        <div className="admin-card-heading admin-table-heading">
          <div>
            <h2>Listado de clientes</h2>
            <p>{clientesFiltrados.length} cliente(s) mostrado(s).</p>
          </div>
        </div>

        <div className="admin-form-grid" style={{ marginBottom: "1rem" }}>
          <label>
            Buscar (CI, nombre, correo, teléfono)
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Ej. CI, nombre o correo"
            />
          </label>
        </div>

        {error && <p className="form-status" role="alert">{error}</p>}

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>CI</th>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Teléfono</th>
                <th>Estado</th>
                <th>Registro</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr>
                  <td colSpan={8}>Cargando clientes...</td>
                </tr>
              )}

              {!cargando && !error && clientesFiltrados.length === 0 && (
                <tr>
                  <td colSpan={8}>No hay clientes para mostrar.</td>
                </tr>
              )}

              {!cargando && !error && clientesFiltrados.map((cliente) => (
                <tr key={cliente.id}>
                  <td>{cliente.id}</td>
                  <td>{cliente.ci}</td>
                  <td>{cliente.nombre_completo}</td>
                  <td>{cliente.correo_electronico || "-"}</td>
                  <td>{cliente.telefono}</td>
                  <td>
                    <span
                      className="status-pill"
                      style={cliente.activo
                        ? { background: "#e8f5ed", color: "#267345", border: "1px solid #cfe8d8" }
                        : { background: "#fbe9eb", color: "#9b1c2f", border: "1px solid #f2ccd2" }}
                    >
                      {cliente.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>{formatFecha(cliente.fecha_registro)}</td>
                  <td>
                    <div className="admin-action-group">
                      <button className="button-secondary" type="button" onClick={() => iniciarEdicion(cliente)}>
                        Editar
                      </button>
                      <button className="button-secondary" type="button" onClick={() => void cambiarEstado(cliente)}>
                        {cliente.activo ? "Desactivar" : "Reactivar"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
