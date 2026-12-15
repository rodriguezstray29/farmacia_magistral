import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminTable from "../../components/AdminTable";
import { createCategory, deleteCategory, fetchCategories, updateCategory } from "../../api/catalog";
import type { Categoria } from "../../types/types";

type FormState = {
  nombre: string;
  descripcion: string;
  activo: boolean;
};

const emptyForm: FormState = { nombre: "", descripcion: "", activo: true };

export function AdminCategoriasPage() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [editando, setEditando] = useState<Categoria | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const data = await fetchCategories();
      setCategorias(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar las categorías.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  function abrirCrear() {
    setEditando(null);
    setForm(emptyForm);
    setMensaje("");
    setError("");
    setFormularioAbierto(true);
  }

  function abrirEditar(categoria: Categoria) {
    setEditando(categoria);
    setForm({
      nombre: categoria.nombre,
      descripcion: categoria.descripcion ?? "",
      activo: categoria.activo,
    });
    setMensaje("");
    setError("");
    setFormularioAbierto(true);
  }

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGuardando(true);
    setMensaje("");
    setError("");
    try {
      const payload = {
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim() || null,
        activo: form.activo,
      };
      if (editando) {
        await updateCategory(editando.id, payload);
        setMensaje("Categoría actualizada correctamente.");
      } else {
        await createCategory(payload);
        setMensaje("Categoría creada correctamente.");
      }
      setFormularioAbierto(false);
      setEditando(null);
      setForm(emptyForm);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la categoría.");
    } finally {
      setGuardando(false);
    }
  }

  async function desactivar(categoria: Categoria) {
    setMensaje("");
    setError("");
    try {
      await deleteCategory(categoria.id);
      setMensaje(`Categoría "${categoria.nombre}" desactivada.`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo desactivar la categoría.");
    }
  }

  const termino = busqueda.toLocaleLowerCase("es").trim();
  const filtradas = categorias.filter((c) =>
    `${c.id} ${c.nombre} ${c.descripcion ?? ""}`.toLocaleLowerCase("es").includes(termino),
  );

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Categorías</h1>
          <p>Gestiona las categorías reales del catálogo.</p>
        </div>
        <button className="button-primary" type="button" onClick={abrirCrear}>
          {formularioAbierto && !editando ? "Cerrar formulario" : "Agregar categoría"}
        </button>
      </div>

      {mensaje && <p className="form-status" role="status">{mensaje}</p>}
      {error && <p className="form-status" role="alert">{error}</p>}

      {formularioAbierto && (
        <form className="admin-card data-form admin-create-form" onSubmit={guardar}>
          <h2>{editando ? "Editar categoría" : "Nueva categoría"}</h2>
          <div className="admin-form-grid">
            <label>
              Nombre *
              <input
                value={form.nombre}
                onChange={(e) => setForm((s) => ({ ...s, nombre: e.target.value }))}
                required
                maxLength={100}
              />
            </label>
            <label>
              Descripción
              <input
                value={form.descripcion}
                onChange={(e) => setForm((s) => ({ ...s, descripcion: e.target.value }))}
                maxLength={255}
              />
            </label>
            <label className="admin-checkbox-field">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => setForm((s) => ({ ...s, activo: e.target.checked }))}
              />
              Categoría activa
            </label>
          </div>
          <div className="admin-action-group">
            <button className="button-primary" type="submit" disabled={guardando}>
              {guardando ? "Guardando..." : "Guardar categoría"}
            </button>
            <button
              className="button-secondary"
              type="button"
              onClick={() => {
                setFormularioAbierto(false);
                setEditando(null);
              }}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <section className="admin-card">
        <div className="admin-card-heading admin-table-heading">
          <div>
            <h2>Categorías registradas</h2>
            <p>{categorias.length} categorías registradas.</p>
          </div>
          <label className="admin-search">
            <span className="sr-only">Buscar categorías</span>
            <input
              type="search"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar..."
            />
          </label>
        </div>
        {cargando ? (
          <p>Cargando categorías...</p>
        ) : (
          <AdminTable
            rows={filtradas}
            columns={[
              { label: "ID", render: (c: Categoria) => c.id },
              { label: "Nombre", render: (c: Categoria) => c.nombre },
              { label: "Descripción", render: (c: Categoria) => c.descripcion || "Sin descripción" },
              {
                label: "Estado",
                render: (c: Categoria) => (
                  <span className={c.activo ? "status-badge active" : "status-badge inactive"}>
                    {c.activo ? "Activa" : "Inactiva"}
                  </span>
                ),
              },
              {
                label: "Acción",
                render: (c: Categoria) => (
                  <div className="admin-action-group">
                    <button className="admin-toggle-button" type="button" onClick={() => abrirEditar(c)}>
                      Editar
                    </button>
                    <button
                      className="admin-toggle-button"
                      type="button"
                      onClick={() => void desactivar(c)}
                      disabled={!c.activo}
                    >
                      {c.activo ? "Desactivar" : "Inactiva"}
                    </button>
                  </div>
                ),
              },
            ]}
            emptyMessage="No hay categorías registradas."
          />
        )}
      </section>
    </div>
  );
}
