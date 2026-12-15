import { useState, type FormEvent } from "react";
import AdminTable from "../../components/AdminTable";
import type { AdminModuleConfig, AdminRecord } from "../../data/adminData";

interface AdminModuleViewProps {
  config: AdminModuleConfig;
}

// Muestra y administra los registros de un módulo.
export function AdminModuleView({ config }: AdminModuleViewProps) {
  const [registros, setRegistros] = useState<AdminRecord[]>(config.registros);
  const [busqueda, setBusqueda] = useState("");
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const soloLectura = config.soloLectura ?? false;
  const resultados = registros.filter((registro) =>
    `${registro.id} ${registro.nombre} ${registro.detalle} ${registro.estado}`
      .toLocaleLowerCase("es")
      .includes(busqueda.toLocaleLowerCase("es").trim()),
  );

  // Valida y agrega un registro de demostración.
  function agregarRegistro(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const datos = new FormData(form);
    const nombre = String(datos.get("nombre") ?? "").trim();
    const detalle = String(datos.get("detalle") ?? "").trim();
    const estado = String(datos.get("estado") ?? "").trim() || "Pendiente";
    const valor = String(datos.get("valor") ?? "").trim() || "Sin definir";

    if (!nombre || !detalle) {
      setMensaje("Completa el nombre y el detalle del registro.");
      return;
    }

    const secuencia = String(registros.length + 1).padStart(3, "0");
    const prefijo = config.titulo
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 3)
      .toUpperCase();
    setRegistros((actuales) => [
      ...actuales,
      { id: `${prefijo}-${secuencia}`, nombre, detalle, estado, valor },
    ]);
    setMensaje(`${nombre} se agregó a la lista de demostración.`);
    setFormularioAbierto(false);
    form.reset();
  }

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>{config.titulo}</h1>
          <p>{config.descripcion}</p>
        </div>
        {!soloLectura && (
          <button
            className="button-primary"
            type="button"
            onClick={() => {
              setFormularioAbierto((abierto) => !abierto);
              setMensaje("");
            }}
          >
            {formularioAbierto ? "Cerrar formulario" : config.accion}
          </button>
        )}
      </div>

      <p className="admin-disclaimer">
        Datos de demostración local; esta sección aún no está conectada al sistema.
      </p>
      {mensaje && <p className="form-status" role="status">{mensaje}</p>}

      {formularioAbierto && !soloLectura && (
        <form
          className="admin-card data-form admin-create-form"
          onSubmit={agregarRegistro}
        >
          <h2>{config.accion}</h2>
          <div className="admin-form-grid">
            <label>
              Nombre *
              <input name="nombre" required maxLength={180} />
            </label>
            <label>
              Detalle *
              <input name="detalle" required maxLength={240} />
            </label>
            <label>
              Estado
              <input name="estado" maxLength={100} />
            </label>
            <label>
              Valor
              <input name="valor" maxLength={100} />
            </label>
          </div>
          <button className="button-primary" type="submit">
            Guardar registro de demostración
          </button>
        </form>
      )}

      <section className="admin-card">
        <div className="admin-card-heading admin-table-heading">
          <div>
            <h2>{soloLectura ? "Categorías del catálogo SQL" : "Registros de ejemplo"}</h2>
            <p>
              {soloLectura
                ? `${registros.length} categorías configuradas en la estructura de datos local.`
                : `${registros.length} filas locales; no se guardan en la base.`}
            </p>
          </div>
          <label className="admin-search">
            <span className="sr-only">Buscar registros</span>
            <input
              type="search"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar..."
            />
          </label>
        </div>
        <AdminTable
          rows={resultados}
          columns={config.columnas}
          emptyMessage="No hay registros que coincidan con la búsqueda."
        />
      </section>
    </div>
  );
}
