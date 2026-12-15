import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminTable from "../../components/AdminTable";
import { useProductos } from "../../components/useProductos";
import {
  createProduct,
  deleteProduct,
  fetchCategories,
  fetchProducts,
  productToPayload,
  updateProduct,
} from "../../api/catalog";
import { createOpeningInventory, fetchBranches, fetchStock, type Branch } from "../../api/inventory";
import type { Categoria, Producto } from "../../types/types";

type FormState = {
  codigo: string;
  nombre: string;
  categoriaId: string;
  precioVenta: string;
  laboratorio: string;
  registroSanitario: string;
  stockMinimo: string;
  descripcion: string;
  presentacion: string;
  concentracion: string;
  unidadMedida: string;
  imagenUrl: string;
  requiereReceta: "No" | "Sí";
  esEsencial: boolean;
  activo: boolean;
};

const emptyForm: FormState = {
  codigo: "",
  nombre: "",
  categoriaId: "",
  precioVenta: "",
  laboratorio: "",
  registroSanitario: "",
  stockMinimo: "0",
  descripcion: "",
  presentacion: "",
  concentracion: "",
  unidadMedida: "",
  imagenUrl: "",
  requiereReceta: "No",
  esEsencial: false,
  activo: true,
};

function formFromProduct(producto: Producto): FormState {
  return {
    codigo: producto.codigo,
    nombre: producto.nombre,
    categoriaId: String(producto.categoriaId),
    precioVenta: String(producto.precioVenta),
    laboratorio: producto.laboratorio ?? "",
    registroSanitario: producto.registroSanitario ?? "",
    stockMinimo: String(producto.stockMinimo ?? 0),
    descripcion: producto.descripcion ?? "",
    presentacion: producto.presentacion ?? "",
    concentracion: producto.concentracion ?? "",
    unidadMedida: producto.unidadMedida ?? "",
    imagenUrl: producto.imagenUrl ?? "",
    requiereReceta: producto.requiereReceta === "Sí" ? "Sí" : "No",
    esEsencial: producto.esEsencial,
    activo: producto.activo,
  };
}

export function AdminProductosPage() {
  const { recargarProductos } = useProductos();
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [productoEditando, setProductoEditando] = useState<Producto | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [sucursales, setSucursales] = useState<Branch[]>([]);
  const [sucursalStockId, setSucursalStockId] = useState("");
  const [stockPorProducto, setStockPorProducto] = useState<Record<number, number | null>>({});
  const [cargandoStock, setCargandoStock] = useState(false);

  // Carga inicial de stock (usa apertura de inventario: crea lote + movimiento)
  const [productoStock, setProductoStock] = useState<Producto | null>(null);
  const [stockForm, setStockForm] = useState({ sucursal_id: "", cantidad: "", numero_lote: "", costo_unitario: "", fecha_vencimiento: "", fecha_fabricacion: "", motivo: "Carga inicial de stock" });
  const [guardandoStock, setGuardandoStock] = useState(false);
  const [errorStock, setErrorStock] = useState("");
  const [mensajeStock, setMensajeStock] = useState("");

  const cargarProductos = useCallback(async () => {
    setCargando(true);
    setErrorCarga("");
    try {
      const data = await fetchProducts({ includeInactive: true });
      setProductos(data);
    } catch (err) {
      setErrorCarga(err instanceof Error ? err.message : "No se pudieron cargar los productos.");
    } finally {
      setCargando(false);
    }
  }, []);

  const cargarCategorias = useCallback(async () => {
    try {
      const data = await fetchCategories();
      setCategorias(data);
    } catch {
      // El error principal se muestra en la carga de productos/formulario.
    }
  }, []);

  const cargarSucursales = useCallback(async () => {
    try {
      const data = await fetchBranches();
      setSucursales(Array.isArray(data) ? data : []);
    } catch {
      setSucursales([]);
    }
  }, []);

  useEffect(() => {
    void cargarProductos();
    void cargarCategorias();
    void cargarSucursales();
  }, [cargarProductos, cargarCategorias, cargarSucursales]);

  useEffect(() => {
    const sucId = Number(sucursalStockId);
    if (!Number.isInteger(sucId) || sucId < 1 || productos.length === 0) {
      setStockPorProducto({});
      return;
    }
    let cancelled = false;
    setStockPorProducto({});
    setCargandoStock(true);
    void Promise.all(
      productos.map(async (p) => {
        try {
          const value = await fetchStock(sucId, p.id);
          return [p.id, typeof value === "number" ? value : Number(value ?? 0)] as const;
        } catch {
          return [p.id, null] as const;
        }
      }),
    ).then((entries) => {
      if (cancelled) return;
      const map: Record<number, number | null> = {};
      for (const [id, value] of entries) map[id] = value;
      setStockPorProducto(map);
    }).finally(() => {
      if (!cancelled) setCargandoStock(false);
    });
    return () => {
      cancelled = true;
    };
  }, [sucursalStockId, productos]);

  function abrirCrear() {
    setProductoEditando(null);
    setForm(emptyForm);
    setFormularioAbierto(true);
    setMensaje("");
    setError("");
  }

  function abrirCargaStock(producto: Producto) {
    setProductoStock(producto);
    setStockForm({
      sucursal_id: sucursalStockId || (sucursales[0] ? String(sucursales[0].id) : ""),
      cantidad: "",
      numero_lote: "",
      costo_unitario: "",
      fecha_vencimiento: "",
      fecha_fabricacion: "",
      motivo: "Carga inicial de stock",
    });
    setErrorStock("");
    setMensajeStock("");
  }

  async function guardarStockInicial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!productoStock) return;
    setErrorStock("");
    setMensajeStock("");

    const sucursalId = Number(stockForm.sucursal_id);
    const cantidad = Number(stockForm.cantidad);
    const costo = stockForm.costo_unitario.trim() ? Number(stockForm.costo_unitario) : undefined;
    const numeroLote = stockForm.numero_lote.trim();
    const motivo = stockForm.motivo.trim();

    if (!Number.isInteger(sucursalId) || sucursalId < 1) { setErrorStock("Selecciona una sucursal."); return; }
    if (!Number.isInteger(cantidad) || cantidad < 1) { setErrorStock("La cantidad inicial debe ser un entero mayor a 0."); return; }
    if (!numeroLote) { setErrorStock("El número de lote es obligatorio."); return; }
    if (costo !== undefined && (!Number.isFinite(costo) || costo < 0)) { setErrorStock("El costo unitario debe ser válido."); return; }
    if (!stockForm.fecha_vencimiento) { setErrorStock("La fecha de vencimiento es obligatoria."); return; }
    if (!motivo) { setErrorStock("El motivo es obligatorio."); return; }

    const sucursalNombre = sucursales.find((s) => s.id === sucursalId)?.nombre ?? `Sucursal #${sucursalId}`;
    const ok = window.confirm(
      `Confirmar carga inicial de stock\n\nProducto: ${productoStock.codigo} - ${productoStock.nombre}\nSucursal: ${sucursalNombre}\nCantidad: ${cantidad}\nLote: ${numeroLote}\nVencimiento: ${stockForm.fecha_vencimiento}\nCosto unitario: ${costo !== undefined ? `Bs ${costo.toFixed(2)}` : "(sin cambio)"}\nMotivo: ${motivo}\n\nEsto creará un lote y un movimiento de inventario (apertura). ¿Continuar?`
    );
    if (!ok) return;

    setGuardandoStock(true);
    try {
      await createOpeningInventory({
        sucursal_id: sucursalId,
        motivo,
        items: [{
          producto_id: productoStock.id,
          cantidad,
          costo_unitario: costo,
          numero_lote: numeroLote,
          fecha_fabricacion: stockForm.fecha_fabricacion || undefined,
          fecha_vencimiento: stockForm.fecha_vencimiento,
        }],
      });

      setMensaje(`Stock inicial registrado para "${productoStock.nombre}".`);
      setProductoStock(null);

      // Refrescar stock real desde backend para la sucursal seleccionada en la tabla.
      const sucIdTabla = Number(sucursalStockId || sucursalId);
      if (Number.isInteger(sucIdTabla) && sucIdTabla > 0) {
        setSucursalStockId(String(sucIdTabla));
        try {
          const value = await fetchStock(sucIdTabla, productoStock.id);
          setStockPorProducto((prev) => ({ ...prev, [productoStock.id]: typeof value === "number" ? value : Number(value ?? 0) }));
        } catch {
          // Si falla la consulta, no inventamos valor; la tabla puede refrescarse manualmente.
        }
      }
      await cargarProductos();
      await recargarProductos();
    } catch (err) {
      setErrorStock(err instanceof Error ? err.message : "No se pudo registrar el stock inicial.");
    } finally {
      setGuardandoStock(false);
    }
  }

  function abrirEditar(producto: Producto) {
    setProductoEditando(producto);
    setForm(formFromProduct(producto));
    setFormularioAbierto(true);
    setMensaje("");
    setError("");
  }

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensaje("");
    setError("");

    const categoriaId = Number(form.categoriaId);
    const precioVenta = Number(form.precioVenta);
    const stockMinimo = Number(form.stockMinimo || 0);
    const imagenUrl = form.imagenUrl.trim();

    if (!form.codigo.trim()) { setError("El código es obligatorio."); return; }
    if (!form.nombre.trim()) { setError("El nombre es obligatorio."); return; }
    if (!Number.isFinite(categoriaId) || categoriaId <= 0) { setError("Selecciona una categoría válida."); return; }
    if (!Number.isFinite(precioVenta) || precioVenta < 0) { setError("El precio de venta debe ser un número válido."); return; }
    if (!Number.isInteger(stockMinimo) || stockMinimo < 0) { setError("El stock mínimo debe ser un entero mayor o igual a 0."); return; }
    if (imagenUrl && imagenUrl.length > 500) { setError("La URL de imagen no debe superar 500 caracteres."); return; }
    if (imagenUrl && !/^https?:\/\//i.test(imagenUrl) && !imagenUrl.startsWith("/")) {
      setError("La imagen debe ser una URL http(s) o una ruta pública.");
      return;
    }

    const payload = productToPayload({
      codigo: form.codigo,
      nombre: form.nombre,
      categoriaId,
      precioVenta,
      laboratorio: form.laboratorio || null,
      registroSanitario: form.registroSanitario || null,
      stockMinimo,
      descripcion: form.descripcion || null,
      presentacion: form.presentacion || null,
      concentracion: form.concentracion || null,
      unidadMedida: form.unidadMedida || null,
      imagenUrl: imagenUrl || null,
      requiereReceta: form.requiereReceta,
      esEsencial: form.esEsencial,
      activo: form.activo,
    });

    setGuardando(true);
    try {
      if (productoEditando) {
        await updateProduct(productoEditando.id, payload);
        setMensaje(`Producto "${form.nombre.trim()}" actualizado correctamente.`);
      } else {
        await createProduct(payload);
        setMensaje(`Producto "${form.nombre.trim()}" creado correctamente.`);
      }
      setFormularioAbierto(false);
      setProductoEditando(null);
      setForm(emptyForm);
      await cargarProductos();
      await recargarProductos();
      await cargarCategorias();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el producto.");
    } finally {
      setGuardando(false);
    }
  }

  async function eliminarOActivar(producto: Producto) {
    setMensaje("");
    setError("");

    if (producto.activo) {
      const confirmado = window.confirm(
        `¿Desactivar el producto "${producto.nombre}"? Dejará de mostrarse en el catálogo público.`,
      );
      if (!confirmado) return;
    }

    try {
      if (producto.activo) {
        await deleteProduct(producto.id);
        setMensaje(`Producto "${producto.nombre}" eliminado (desactivado) correctamente.`);
      } else {
        await updateProduct(producto.id, productToPayload({ ...producto, activo: true }));
        setMensaje(`Producto "${producto.nombre}" activado correctamente.`);
      }
      await cargarProductos();
      await recargarProductos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el estado del producto.");
    }
  }

  const termino = busqueda.toLocaleLowerCase("es").trim();
  const productosFiltrados = productos.filter((producto) =>
    `${producto.codigo} ${producto.nombre}`.toLocaleLowerCase("es").includes(termino),
  );

  const categoriasActivas = categorias.filter((c) => c.activo || c.id === productoEditando?.categoriaId);

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Productos</h1>
          <p>Gestiona los productos reales del catálogo.</p>
        </div>
        <button
          className="button-primary"
          type="button"
          onClick={() => {
            if (formularioAbierto) {
              setFormularioAbierto(false);
              setProductoEditando(null);
            } else {
              abrirCrear();
            }
          }}
        >
          {formularioAbierto ? "Cerrar formulario" : "Agregar producto"}
        </button>
      </div>

      <p className="admin-disclaimer">
        Administra el catálogo de productos, precios, existencias y disponibilidad.
      </p>

      {mensaje && <p className="form-status" role="status">{mensaje}</p>}
      {error && <p className="form-status" role="alert">{error}</p>}
      {errorCarga && <p className="form-status" role="alert">{errorCarga}</p>}

      {formularioAbierto && (
        <form className="admin-card data-form admin-create-form" onSubmit={guardar}>
          <fieldset className="admin-form-section">
            <legend>Información básica</legend>
            <div className="admin-form-grid">
              <label>
                Código *
                <input value={form.codigo} onChange={(e) => setForm((s) => ({ ...s, codigo: e.target.value }))} required maxLength={60} />
              </label>
              <label>
                Nombre *
                <input value={form.nombre} onChange={(e) => setForm((s) => ({ ...s, nombre: e.target.value }))} required maxLength={180} />
              </label>
              <label>
                Categoría *
                <select value={form.categoriaId} onChange={(e) => setForm((s) => ({ ...s, categoriaId: e.target.value }))} required>
                  <option value="" disabled>Selecciona una categoría</option>
                  {categoriasActivas.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>{categoria.nombre}</option>
                  ))}
                </select>
              </label>
              <label>
                Precio de venta (Bs) *
                <input type="number" min="0" step="0.01" value={form.precioVenta} onChange={(e) => setForm((s) => ({ ...s, precioVenta: e.target.value }))} required />
              </label>
            </div>
          </fieldset>

          <fieldset className="admin-form-section">
            <legend>Información farmacéutica e inventario</legend>
            <div className="admin-form-grid">
              <label>Presentación<input value={form.presentacion} onChange={(e) => setForm((s) => ({ ...s, presentacion: e.target.value }))} maxLength={100} /></label>
              <label>Concentración<input value={form.concentracion} onChange={(e) => setForm((s) => ({ ...s, concentracion: e.target.value }))} maxLength={100} /></label>
              <label>Unidad de medida<input value={form.unidadMedida} onChange={(e) => setForm((s) => ({ ...s, unidadMedida: e.target.value }))} maxLength={40} /></label>
              <label>Laboratorio<input value={form.laboratorio} onChange={(e) => setForm((s) => ({ ...s, laboratorio: e.target.value }))} maxLength={150} /></label>
              <label>Registro sanitario<input value={form.registroSanitario} onChange={(e) => setForm((s) => ({ ...s, registroSanitario: e.target.value }))} maxLength={100} /></label>
              <label>Stock mínimo<input type="number" min="0" step="1" value={form.stockMinimo} onChange={(e) => setForm((s) => ({ ...s, stockMinimo: e.target.value }))} /></label>
              <label>URL de imagen (http/https o ruta pública)<input type="text" value={form.imagenUrl} onChange={(e) => setForm((s) => ({ ...s, imagenUrl: e.target.value }))} maxLength={500} placeholder="https://ejemplo.com/imagen.jpg" /></label>
              <label>Descripción<textarea value={form.descripcion} onChange={(e) => setForm((s) => ({ ...s, descripcion: e.target.value }))} rows={3} /></label>
              <label>
                Requiere receta
                <select value={form.requiereReceta} onChange={(e) => setForm((s) => ({ ...s, requiereReceta: e.target.value as "No" | "Sí" }))}>
                  <option value="No">No</option>
                  <option value="Sí">Sí</option>
                </select>
              </label>
              <label className="admin-checkbox-field"><input type="checkbox" checked={form.esEsencial} onChange={(e) => setForm((s) => ({ ...s, esEsencial: e.target.checked }))} />Producto esencial</label>
              <label className="admin-checkbox-field"><input type="checkbox" checked={form.activo} onChange={(e) => setForm((s) => ({ ...s, activo: e.target.checked }))} />Producto activo</label>
            </div>
          </fieldset>
          <div className="admin-action-group">
            <button className="button-primary" type="submit" disabled={guardando}>
              {guardando ? "Guardando..." : productoEditando ? "Guardar cambios" : "Crear producto"}
            </button>
            <button className="button-secondary" type="button" onClick={() => { setFormularioAbierto(false); setProductoEditando(null); }}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {productoStock && (
        <form className="admin-card data-form admin-create-form" onSubmit={guardarStockInicial} style={{ marginBottom: '1rem' }}>
          <h2>Cargar stock inicial</h2>
          <p>Producto: <strong>{productoStock.codigo} - {productoStock.nombre}</strong></p>
          <p style={{ marginTop: 0 }}>Esta acción registra una <strong>apertura de inventario</strong> (lote + movimiento) en la sucursal seleccionada. No crea compras ficticias.</p>
          {mensajeStock && <p className="form-status" role="status">{mensajeStock}</p>}
          {errorStock && <p className="form-status" role="alert">{errorStock}</p>}
          <div className="admin-form-grid">
            <label>Sucursal *
              <select value={stockForm.sucursal_id} onChange={(e) => setStockForm((st) => ({ ...st, sucursal_id: e.target.value }))} required>
                <option value="">Selecciona sucursal</option>
                {sucursales.map((suc) => <option key={suc.id} value={suc.id}>{suc.nombre}</option>)}
              </select>
            </label>
            <label>Cantidad inicial *<input type="number" min="1" step="1" value={stockForm.cantidad} onChange={(e) => setStockForm((st) => ({ ...st, cantidad: e.target.value }))} required /></label>
            <label>Número de lote *<input value={stockForm.numero_lote} onChange={(e) => setStockForm((st) => ({ ...st, numero_lote: e.target.value }))} maxLength={80} required /></label>
            <label>Costo unitario (Bs)<input type="number" min="0" step="0.01" value={stockForm.costo_unitario} onChange={(e) => setStockForm((st) => ({ ...st, costo_unitario: e.target.value }))} /></label>
            <label>Fecha de fabricación<input type="date" value={stockForm.fecha_fabricacion} onChange={(e) => setStockForm((st) => ({ ...st, fecha_fabricacion: e.target.value }))} /></label>
            <label>Fecha de vencimiento *<input type="date" value={stockForm.fecha_vencimiento} onChange={(e) => setStockForm((st) => ({ ...st, fecha_vencimiento: e.target.value }))} required /></label>
            <label>Motivo *<input value={stockForm.motivo} onChange={(e) => setStockForm((st) => ({ ...st, motivo: e.target.value }))} maxLength={255} required /></label>
          </div>
          <div className="admin-action-group" style={{ marginTop: '1rem' }}>
            <button className="button-primary" type="submit" disabled={guardandoStock}>{guardandoStock ? 'Guardando...' : 'Registrar stock inicial'}</button>
            <button className="button-secondary" type="button" onClick={() => setProductoStock(null)} disabled={guardandoStock}>Cancelar</button>
          </div>
          <p style={{ fontSize: 12, color: '#6b7280', marginTop: '0.75rem' }}>Si el producto no existe en el catálogo, créalo antes en la sección Productos.</p>
        </form>
      )}

      <section className="admin-card">
        <div className="admin-card-heading admin-table-heading">
          <div>
            <h2>Catálogo de productos</h2>
            <p>{productos.filter((p) => p.activo).length} productos activos de {productos.length} registrados.</p>
          </div>
          <div className="admin-action-group" style={{ flexWrap: "wrap" }}>
            <label className="admin-search">
              <span className="sr-only">Sucursal para stock disponible</span>
              <select value={sucursalStockId} onChange={(e) => setSucursalStockId(e.target.value)}>
                <option value="">Stock disponible: seleccionar sucursal</option>
                {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
              </select>
            </label>
            <label className="admin-search">
              <span className="sr-only">Buscar productos</span>
              <input type="search" value={busqueda} onChange={(event) => setBusqueda(event.target.value)} placeholder="Buscar producto..." />
            </label>
          </div>
        </div>
        {cargando ? (
          <p>Cargando productos...</p>
        ) : (
          <AdminTable
            rows={productosFiltrados}
            columns={[
              { label: "Código", render: (p: Producto) => p.codigo },
              { label: "Producto", render: (p: Producto) => p.nombre },
              { label: "Categoría", render: (p: Producto) => p.categoria },
              { label: "Precio", render: (p: Producto) => `Bs ${p.precioVenta.toFixed(2)}` },
              { label: "Stock mínimo", render: (p: Producto) => p.stockMinimo },
              {
                label: "Stock disp. (sucursal)",
                render: (p: Producto) => {
                  if (!sucursalStockId) return "Selecciona sucursal";
                  if (cargandoStock && !(p.id in stockPorProducto)) return "Cargando...";
                  const v = stockPorProducto[p.id];
                  return v === null || v === undefined ? "-" : v;
                },
              },
              { label: "Receta", render: (p: Producto) => p.requiereReceta },
              {
                label: "Estado",
                render: (p: Producto) => (
                  <span className={p.activo ? "status-badge active" : "status-badge inactive"}>
                    {p.activo ? "Activo" : "Inactivo"}
                  </span>
                ),
              },
              {
                label: "Acción",
                render: (p: Producto) => (
                  <div className="admin-action-group">
                    <button className="admin-toggle-button" type="button" onClick={() => abrirCargaStock(p)}>Cargar stock inicial</button>
                    <button className="admin-toggle-button" type="button" onClick={() => abrirEditar(p)}>Editar</button>
                    <button className="admin-toggle-button" type="button" onClick={() => void eliminarOActivar(p)}>
                      {p.activo ? "Eliminar" : "Activar"}
                    </button>
                  </div>
                ),
              },
            ]}
            emptyMessage="No hay productos registrados."
          />
        )}
      </section>
    </div>
  );
}




