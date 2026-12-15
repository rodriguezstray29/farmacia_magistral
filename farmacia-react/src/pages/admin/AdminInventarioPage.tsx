import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import AdminTable from "../../components/AdminTable";
import { fetchProducts } from "../../api/catalog";
import {
  adjustStock,
  createOpeningInventory,
  fetchBatches,
  fetchBranches,
  fetchExpiringAlerts,
  fetchLowStockAlerts,
  fetchMovements,
  fetchStock,
  type Branch,
  type ExpiringLotAlert,
  type InventoryBatch,
  type LowStockAlert,
  type StockMovement,
} from "../../api/inventory";
import type { Producto } from "../../types/types";

type AdjustType = "AJUSTE_POSITIVO" | "AJUSTE_NEGATIVO";
type Tab = "lotes" | "apertura" | "movimientos" | "ajustes" | "alertas";

const MOV_TIPOS = ["ENTRADA_COMPRA","SALIDA_VENTA","RESERVA","LIBERACION_RESERVA","AJUSTE_POSITIVO","AJUSTE_NEGATIVO","DEVOLUCION","VENCIMIENTO"];

export function AdminInventarioPage() {
  const [tab, setTab] = useState<Tab>("lotes");
  const [productos, setProductos] = useState<Producto[]>([]);
  const [sucursales, setSucursales] = useState<Branch[]>([]);
  const [cargandoBase, setCargandoBase] = useState(true);
  const [errorBase, setErrorBase] = useState("");

  // lotes
  const [loteSucursalId, setLoteSucursalId] = useState("");
  const [loteProductoId, setLoteProductoId] = useState("");
  const [loteEstado, setLoteEstado] = useState("");
  const [lotes, setLotes] = useState<InventoryBatch[]>([]);
  const [cargandoLotes, setCargandoLotes] = useState(false);
  const [errorLotes, setErrorLotes] = useState("");
  const [stockConsulta, setStockConsulta] = useState<number | null>(null);

  // apertura
  const [apSucursalId, setApSucursalId] = useState("");
  const [apMotivo, setApMotivo] = useState("Apertura de inventario inicial");
  const [apItems, setApItems] = useState([{ producto_id: "", cantidad: "", costo_unitario: "", numero_lote: "", fecha_fabricacion: "", fecha_vencimiento: "" }]);
  const [guardandoAp, setGuardandoAp] = useState(false);
  const [msgAp, setMsgAp] = useState("");
  const [errAp, setErrAp] = useState("");

  // movimientos
  const [movSucursalId, setMovSucursalId] = useState("");
  const [movProductoId, setMovProductoId] = useState("");
  const [movTipo, setMovTipo] = useState("");
  const [movDesde, setMovDesde] = useState("");
  const [movHasta, setMovHasta] = useState("");
  const [movimientos, setMovimientos] = useState<StockMovement[]>([]);
  const [cargandoMov, setCargandoMov] = useState(false);
  const [errorMov, setErrorMov] = useState("");

  // ajuste
  const [ajusteSucursalId, setAjusteSucursalId] = useState("");
  const [ajusteProductoId, setAjusteProductoId] = useState("");
  const [ajusteLoteId, setAjusteLoteId] = useState("");
  const [ajusteLotes, setAjusteLotes] = useState<InventoryBatch[]>([]);
  const [cargandoLotesAjuste, setCargandoLotesAjuste] = useState(false);
  const [ajusteTipo, setAjusteTipo] = useState<AdjustType>("AJUSTE_POSITIVO");
  const [ajusteCantidad, setAjusteCantidad] = useState("1");
  const [ajusteMotivo, setAjusteMotivo] = useState("");
  const [guardandoAjuste, setGuardandoAjuste] = useState(false);
  const [mensajeAjuste, setMensajeAjuste] = useState("");
  const [errorAjuste, setErrorAjuste] = useState("");

  // alertas
  const [diasVencimiento, setDiasVencimiento] = useState("90");
  const [alertasVencimiento, setAlertasVencimiento] = useState<ExpiringLotAlert[]>([]);
  const [alertasStockMinimo, setAlertasStockMinimo] = useState<LowStockAlert[]>([]);
  const [cargandoAlertas, setCargandoAlertas] = useState(true);
  const [errorAlertas, setErrorAlertas] = useState("");
  const [filtroAlertas, setFiltroAlertas] = useState("");

  const cargarBase = useCallback(async () => {
    setCargandoBase(true);
    setErrorBase("");
    try {
      const [prods, branches] = await Promise.all([
        fetchProducts({ includeInactive: false }),
        fetchBranches(),
      ]);
      setProductos(prods);
      setSucursales(branches);
      if (branches.length > 0) {
        const first = String(branches[0].id);
        setLoteSucursalId((p) => p || first);
        setApSucursalId((p) => p || first);
        setMovSucursalId((p) => p || first);
        setAjusteSucursalId((p) => p || first);
      }
    } catch (err) {
      setErrorBase(err instanceof Error ? err.message : "No se pudieron cargar productos/sucursales.");
    } finally {
      setCargandoBase(false);
    }
  }, []);

  const cargarAlertas = useCallback(async (days: number) => {
    setCargandoAlertas(true);
    setErrorAlertas("");
    try {
      const [vencimiento, minimo] = await Promise.all([fetchExpiringAlerts(days), fetchLowStockAlerts()]);
      setAlertasVencimiento(Array.isArray(vencimiento) ? vencimiento : []);
      setAlertasStockMinimo(Array.isArray(minimo) ? minimo : []);
    } catch (err) {
      setErrorAlertas(err instanceof Error ? err.message : "No se pudieron cargar las alertas de inventario.");
    } finally {
      setCargandoAlertas(false);
    }
  }, []);

  useEffect(() => { void cargarBase(); }, [cargarBase]);
  useEffect(() => { void cargarAlertas(90); }, [cargarAlertas]);

  const productoPorId = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  const sucursalPorId = useMemo(() => new Map(sucursales.map((s) => [s.id, s])), [sucursales]);

  async function cargarLotes() {
    setCargandoLotes(true); setErrorLotes(""); setStockConsulta(null);
    try {
      const sucId = loteSucursalId ? Number(loteSucursalId) : undefined;
      const prodId = loteProductoId ? Number(loteProductoId) : undefined;
      const data = await fetchBatches({ sucursalId: sucId, productoId: prodId, estado: loteEstado || undefined });
      setLotes(Array.isArray(data) ? data : []);
      if (sucId && prodId) {
        const stock = await fetchStock(sucId, prodId);
        setStockConsulta(typeof stock === "number" ? stock : Number(stock ?? 0));
      }
    } catch (err) {
      setErrorLotes(err instanceof Error ? err.message : "No se pudieron cargar los lotes.");
      setLotes([]);
    } finally {
      setCargandoLotes(false);
    }
  }

  async function cargarMovimientos() {
    setCargandoMov(true); setErrorMov("");
    try {
      const data = await fetchMovements({
        sucursalId: movSucursalId ? Number(movSucursalId) : undefined,
        productoId: movProductoId ? Number(movProductoId) : undefined,
        tipo: movTipo || undefined,
        desde: movDesde || undefined,
        hasta: movHasta || undefined,
        limit: 200,
      });
      setMovimientos(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMov(err instanceof Error ? err.message : "No se pudieron cargar los movimientos.");
      setMovimientos([]);
    } finally {
      setCargandoMov(false);
    }
  }

  function actualizarApItem(i: number, patch: Partial<typeof apItems[number]>) {
    setApItems((prev) => prev.map((it, idx) => idx === i ? { ...it, ...patch } : it));
  }

  async function guardarApertura(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsgAp(""); setErrAp("");
    const sucId = Number(apSucursalId);
    if (!Number.isInteger(sucId) || sucId < 1) return setErrAp("Selecciona una sucursal.");
    if (!apMotivo.trim()) return setErrAp("El motivo de apertura es obligatorio.");
    const items = apItems.map((it) => ({
      producto_id: Number(it.producto_id),
      cantidad: Number(it.cantidad),
      costo_unitario: it.costo_unitario.trim() ? Number(it.costo_unitario) : undefined,
      numero_lote: it.numero_lote.trim(),
      fecha_fabricacion: it.fecha_fabricacion || undefined,
      fecha_vencimiento: it.fecha_vencimiento,
    }));
    for (const [idx, it] of items.entries()) {
      if (!Number.isInteger(it.producto_id) || it.producto_id < 1) return setErrAp(`Ítem ${idx + 1}: selecciona un producto.`);
      if (!Number.isInteger(it.cantidad) || it.cantidad < 1) return setErrAp(`Ítem ${idx + 1}: cantidad inválida.`);
      if (!it.numero_lote) return setErrAp(`Ítem ${idx + 1}: el número de lote es obligatorio.`);
      if (!it.fecha_vencimiento) return setErrAp(`Ítem ${idx + 1}: la fecha de vencimiento es obligatoria.`);
      if (it.costo_unitario !== undefined && (!Number.isFinite(it.costo_unitario) || it.costo_unitario < 0)) return setErrAp(`Ítem ${idx + 1}: costo inválido.`);
    }
    const sucNombre = sucursalPorId.get(sucId)?.nombre ?? `Sucursal #${sucId}`;
    const resumen = items.map((it) => {
      const p = productoPorId.get(it.producto_id);
      return `- ${p ? `${p.codigo} ${p.nombre}` : `Producto ${it.producto_id}`}: ${it.cantidad} uds, lote ${it.numero_lote}`;
    }).join("\n");
    if (!window.confirm(`Confirmar apertura de inventario\n\nSucursal: ${sucNombre}\nMotivo: ${apMotivo.trim()}\n\n${resumen}\n\nSe crearán lotes y movimientos de entrada (AJUSTE_POSITIVO / APERTURA_INVENTARIO). ¿Continuar?`)) return;

    setGuardandoAp(true);
    try {
      const res = await createOpeningInventory({ sucursal_id: sucId, motivo: apMotivo.trim(), items });
      setMsgAp(`Apertura registrada correctamente. Lotes creados: ${res.cantidad_lotes}.`);
      setApItems([{ producto_id: "", cantidad: "", costo_unitario: "", numero_lote: "", fecha_fabricacion: "", fecha_vencimiento: "" }]);
      await cargarLotes();
      await cargarMovimientos();
    } catch (err) {
      setErrAp(err instanceof Error ? err.message : "No se pudo registrar la apertura de inventario.");
    } finally {
      setGuardandoAp(false);
    }
  }

  async function cargarLotesParaAjuste(sucId?: number, prodId?: number) {
    const s = sucId ?? Number(ajusteSucursalId);
    const p = prodId ?? Number(ajusteProductoId);
    setAjusteLoteId("");
    setAjusteLotes([]);
    setErrorAjuste("");
    if (!Number.isInteger(s) || s < 1 || !Number.isInteger(p) || p < 1) return;
    setCargandoLotesAjuste(true);
    try {
      // Para ajuste mostramos lotes DISPONIBLES/AGOTADOS del producto+sucursal (no vencidos bloqueados no se ajustan normal)
      const data = await fetchBatches({ sucursalId: s, productoId: p });
      const filtrados = (Array.isArray(data) ? data : []).filter((l) => l.estado === "DISPONIBLE" || l.estado === "AGOTADO");
      setAjusteLotes(filtrados);
    } catch (err) {
      setErrorAjuste(err instanceof Error ? err.message : "No se pudieron cargar los lotes para ajuste.");
    } finally {
      setCargandoLotesAjuste(false);
    }
  }

  async function onSubmitAjuste(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMensajeAjuste(""); setErrorAjuste("");
    const sucId = Number(ajusteSucursalId);
    const prodId = Number(ajusteProductoId);
    const loteId = Number(ajusteLoteId);
    const cantidad = Number(ajusteCantidad);
    const motivo = ajusteMotivo.trim();
    if (!Number.isInteger(sucId) || sucId < 1) return setErrorAjuste("Selecciona una sucursal.");
    if (!Number.isInteger(prodId) || prodId < 1) return setErrorAjuste("Selecciona un producto.");
    if (!Number.isInteger(loteId) || loteId < 1) return setErrorAjuste("Selecciona un lote para ajustar.");
    if (!Number.isInteger(cantidad) || cantidad < 1) return setErrorAjuste("La cantidad debe ser un entero mayor a 0.");
    if (!motivo) return setErrorAjuste("El motivo del ajuste es obligatorio.");

    const producto = productoPorId.get(prodId);
    const sucursal = sucursalPorId.get(sucId);
    const lote = ajusteLotes.find((l) => l.id === loteId);
    const nombreProducto = producto ? `${producto.codigo} - ${producto.nombre}` : `Producto #${prodId}`;
    const nombreSucursal = sucursal ? sucursal.nombre : `Sucursal #${sucId}`;
    const nombreLote = lote ? `${lote.numero_lote} (actual: ${lote.cantidad_actual}, vence: ${String(lote.fecha_vencimiento).slice(0, 10)})` : `Lote #${loteId}`;
    const tipoLabel = ajusteTipo === "AJUSTE_POSITIVO" ? "Ajuste positivo" : "Ajuste negativo";
    if (!window.confirm(`Confirmar ajuste de inventario:\n\nProducto: ${nombreProducto}\nSucursal: ${nombreSucursal}\nLote: ${nombreLote}\nTipo: ${tipoLabel}\nCantidad: ${cantidad}\nMotivo: ${motivo}\n\nSe ajustará únicamente el lote seleccionado. ¿Deseas continuar?`)) return;

    setGuardandoAjuste(true);
    try {
      await adjustStock({ sucursal_id: sucId, producto_id: prodId, lote_id: loteId, cantidad, tipo: ajusteTipo, motivo });
      setMensajeAjuste("Ajuste registrado correctamente.");
      setAjusteMotivo(""); setAjusteCantidad("1");
      await Promise.all([cargarLotesParaAjuste(sucId, prodId), cargarLotes(), cargarMovimientos(), cargarAlertas(Number(diasVencimiento) || 90)]);
    } catch (err) {
      setErrorAjuste(err instanceof Error ? err.message : "No se pudo registrar el ajuste.");
    } finally { setGuardandoAjuste(false); }
  }

  const filtro = filtroAlertas.trim().toLowerCase();
  const alertasVencimientoFiltradas = useMemo(() => !filtro ? alertasVencimiento : alertasVencimiento.filter((a) => `${a.codigo} ${a.producto} ${a.numero_lote} ${a.sucursal}`.toLowerCase().includes(filtro)), [alertasVencimiento, filtro]);
  const alertasStockFiltradas = useMemo(() => !filtro ? alertasStockMinimo : alertasStockMinimo.filter((a) => `${a.codigo} ${a.producto} ${a.sucursal} ${a.sucursal_id}`.toLowerCase().includes(filtro)), [alertasStockMinimo, filtro]);

  const fmtDate = (v: string | null | undefined) => v ? String(v).slice(0, 10) : "-";
  const fmtDateTime = (v: string | null | undefined) => v ? new Date(v).toLocaleString("es-BO") : "-";

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Inventario y lotes</h1>
          <p>Consulta existencias por lote, registra aperturas de inventario, revisa movimientos y aplica ajustes de forma controlada.</p>
        </div>
        <div className="admin-action-group">
          <button className="button-secondary" type="button" onClick={() => { void cargarBase(); void cargarAlertas(Number(diasVencimiento) || 90); }} disabled={cargandoBase || cargandoAlertas}>
            {cargandoBase || cargandoAlertas ? "Actualizando..." : "Actualizar datos"}
          </button>
        </div>
      </div>

      {errorBase && <p className="form-status" role="alert">{errorBase}</p>}

      <div className="admin-action-group" style={{ marginBottom: "1rem", flexWrap: "wrap" }}>
        {([
          ["lotes", "Lotes / stock"],
          ["apertura", "Apertura inicial"],
          ["movimientos", "Movimientos (kardex)"],
          ["ajustes", "Ajustes"],
          ["alertas", "Alertas"],
        ] as [Tab, string][]).map(([key, label]) => (
          <button key={key} className={tab === key ? "button-primary" : "button-secondary"} type="button" onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === "lotes" && (
        <section className="admin-card" style={{ marginBottom: "1rem" }}>
          <div className="admin-card-heading">
            <div>
              <h2>Lotes y existencias</h2>
              <p>Consulta los lotes registrados y revisa la disponibilidad por sucursal, producto y estado.</p>
            </div>
          </div>
          <div className="admin-form-grid data-form">
            <label>Sucursal
              <select value={loteSucursalId} onChange={(e) => setLoteSucursalId(e.target.value)}>
                <option value="">Todas</option>
                {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
              </select>
            </label>
            <label>Producto
              <select value={loteProductoId} onChange={(e) => setLoteProductoId(e.target.value)}>
                <option value="">Todos</option>
                {productos.map((p) => <option key={p.id} value={p.id}>{p.codigo} - {p.nombre}</option>)}
              </select>
            </label>
            <label>Estado
              <select value={loteEstado} onChange={(e) => setLoteEstado(e.target.value)}>
                <option value="">Todos</option>
                <option value="DISPONIBLE">DISPONIBLE</option>
                <option value="AGOTADO">AGOTADO</option>
                <option value="VENCIDO">VENCIDO</option>
                <option value="BLOQUEADO">BLOQUEADO</option>
              </select>
            </label>
          </div>
          <div className="admin-action-group" style={{ marginTop: "1rem" }}>
            <button className="button-primary" type="button" onClick={() => void cargarLotes()} disabled={cargandoLotes}>{cargandoLotes ? "Consultando..." : "Consultar lotes"}</button>
          </div>
          {errorLotes && <p className="form-status" role="alert">{errorLotes}</p>}
          {stockConsulta !== null && (
            <div className="admin-card" style={{ marginTop: "1rem", padding: "1rem 1.25rem", background: "var(--color-white)" }}>
              <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.82rem" }}>Stock disponible</p>
              <p style={{ margin: "0.25rem 0 0", fontSize: "1.15rem", fontWeight: 700, color: "var(--color-text-primary)" }}>
                {stockConsulta} unidades
              </p>
              <p style={{ margin: "0.35rem 0 0", color: "var(--color-text-muted)", fontSize: "0.8rem" }}>
                {productoPorId.get(Number(loteProductoId))?.nombre ?? "Producto seleccionado"} · {sucursalPorId.get(Number(loteSucursalId))?.nombre ?? "Sucursal seleccionada"}
              </p>
            </div>
          )}
          <div style={{ marginTop: "1rem" }}>
            <AdminTable
              rows={lotes}
              columns={[
                { label: "ID", render: (l: InventoryBatch) => l.id },
                { label: "Producto", render: (l: InventoryBatch) => l.producto ? `${l.producto.codigo} - ${l.producto.nombre}` : l.producto_id },
                { label: "Sucursal", render: (l: InventoryBatch) => l.sucursal?.nombre ?? l.sucursal_id },
                { label: "Lote", render: (l: InventoryBatch) => l.numero_lote },
                { label: "F. fabricación", render: (l: InventoryBatch) => fmtDate(l.fecha_fabricacion) },
                { label: "F. vencimiento", render: (l: InventoryBatch) => fmtDate(l.fecha_vencimiento) },
                { label: "Cant. inicial", render: (l: InventoryBatch) => l.cantidad_inicial },
                { label: "Cant. actual", render: (l: InventoryBatch) => l.cantidad_actual },
                { label: "Estado", render: (l: InventoryBatch) => <span className={l.estado === "DISPONIBLE" ? "status-badge active" : "status-badge inactive"}>{l.estado}</span> },
                { label: "Costo unit.", render: (l: InventoryBatch) => `Bs ${Number(l.costo_unitario).toFixed(2)}` },
              ]}
              emptyMessage={cargandoLotes ? "Cargando lotes..." : "No hay lotes para el filtro seleccionado (o no se ha consultado)."}
            />
          </div>
        </section>
      )}

      {tab === "apertura" && (
        <section className="admin-card" style={{ marginBottom: "1rem" }}>
          <div className="admin-card-heading">
            <div>
              <h2>Apertura de inventario inicial</h2>
              <p>Registra existencias iniciales por sucursal y producto. Cada ítem creará su lote correspondiente en el inventario.</p>
            </div>
          </div>
          {msgAp && <p className="form-status" role="status">{msgAp}</p>}
          {errAp && <p className="form-status" role="alert">{errAp}</p>}
          <form className="data-form" onSubmit={guardarApertura}>
            <div className="admin-form-grid">
              <label>Sucursal *
                <select value={apSucursalId} onChange={(e) => setApSucursalId(e.target.value)} required>
                  <option value="">Selecciona sucursal</option>
                  {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
              </label>
              <label>Motivo de apertura *
                <input value={apMotivo} onChange={(e) => setApMotivo(e.target.value)} maxLength={255} required />
              </label>
            </div>
            <h3>Ítems de apertura</h3>
            {apItems.map((it, i) => (
              <div key={i} className="admin-form-grid" style={{ border: "1px solid #e5e7eb", padding: "0.75rem", borderRadius: 8, marginBottom: "0.75rem" }}>
                <label>Producto *<select value={it.producto_id} onChange={(e) => actualizarApItem(i, { producto_id: e.target.value })} required>
                  <option value="">Selecciona producto</option>
                  {productos.map((p) => <option key={p.id} value={p.id}>{p.codigo} - {p.nombre}</option>)}
                </select></label>
                <label>Cantidad inicial *<input type="number" min="1" step="1" value={it.cantidad} onChange={(e) => actualizarApItem(i, { cantidad: e.target.value })} required /></label>
                <label>Costo unitario (opcional)<input type="number" min="0" step="0.01" value={it.costo_unitario} onChange={(e) => actualizarApItem(i, { costo_unitario: e.target.value })} /></label>
                <label>Número de lote *<input value={it.numero_lote} onChange={(e) => actualizarApItem(i, { numero_lote: e.target.value })} maxLength={80} required /></label>
                <label>Fecha fabricación<input type="date" value={it.fecha_fabricacion} onChange={(e) => actualizarApItem(i, { fecha_fabricacion: e.target.value })} /></label>
                <label>Fecha vencimiento *<input type="date" value={it.fecha_vencimiento} onChange={(e) => actualizarApItem(i, { fecha_vencimiento: e.target.value })} required /></label>
                <div style={{ display: "flex", alignItems: "end" }}>
                  <button type="button" className="button-secondary" onClick={() => setApItems((prev) => prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i))} disabled={apItems.length === 1}>Quitar</button>
                </div>
              </div>
            ))}
            <div className="admin-action-group" style={{ marginBottom: "1rem" }}>
              <button type="button" className="button-secondary" onClick={() => setApItems((prev) => [...prev, { producto_id: "", cantidad: "", costo_unitario: "", numero_lote: "", fecha_fabricacion: "", fecha_vencimiento: "" }])}>Agregar ítem</button>
            </div>
            <button className="button-primary" type="submit" disabled={guardandoAp}>{guardandoAp ? "Guardando..." : "Registrar apertura de inventario"}</button>
          </form>
        </section>
      )}

      {tab === "movimientos" && (
        <section className="admin-card" style={{ marginBottom: "1rem" }}>
          <div className="admin-card-heading">
            <div>
              <h2>Movimientos de inventario (kardex)</h2>
              <p>Historial real de entradas, salidas, ajustes y reservas/liberaciones.</p>
            </div>
          </div>
          <div className="admin-form-grid data-form">
            <label>Sucursal
              <select value={movSucursalId} onChange={(e) => setMovSucursalId(e.target.value)}>
                <option value="">Todas</option>
                {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
              </select>
            </label>
            <label>Producto
              <select value={movProductoId} onChange={(e) => setMovProductoId(e.target.value)}>
                <option value="">Todos</option>
                {productos.map((p) => <option key={p.id} value={p.id}>{p.codigo} - {p.nombre}</option>)}
              </select>
            </label>
            <label>Tipo
              <select value={movTipo} onChange={(e) => setMovTipo(e.target.value)}>
                <option value="">Todos</option>
                {MOV_TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label>Desde<input type="date" value={movDesde} onChange={(e) => setMovDesde(e.target.value)} /></label>
            <label>Hasta<input type="date" value={movHasta} onChange={(e) => setMovHasta(e.target.value)} /></label>
          </div>
          <div className="admin-action-group" style={{ marginTop: "1rem" }}>
            <button className="button-primary" type="button" onClick={() => void cargarMovimientos()} disabled={cargandoMov}>{cargandoMov ? "Consultando..." : "Consultar movimientos"}</button>
          </div>
          {errorMov && <p className="form-status" role="alert">{errorMov}</p>}
          <div style={{ marginTop: "1rem" }}>
            <AdminTable
              rows={movimientos}
              columns={[
                { label: "Fecha", render: (m: StockMovement) => fmtDateTime(m.fecha_movimiento) },
                { label: "Tipo", render: (m: StockMovement) => m.tipo },
                { label: "Producto", render: (m: StockMovement) => m.producto ? `${m.producto.codigo} - ${m.producto.nombre}` : m.producto_id },
                { label: "Sucursal", render: (m: StockMovement) => m.sucursal?.nombre ?? m.sucursal_id },
                { label: "Lote", render: (m: StockMovement) => m.lote?.numero_lote ?? (m.lote_id ?? "-") },
                { label: "Cantidad", render: (m: StockMovement) => m.cantidad },
                { label: "Ref.", render: (m: StockMovement) => m.referencia_tipo ? `${m.referencia_tipo}${m.referencia_id ? ` #${m.referencia_id}` : ""}` : "-" },
                { label: "Motivo", render: (m: StockMovement) => m.motivo || "-" },
              ]}
              emptyMessage={cargandoMov ? "Cargando movimientos..." : "No hay movimientos para el filtro seleccionado (o no se ha consultado)."}
            />
          </div>
        </section>
      )}

      {tab === "ajustes" && (
        <section className="admin-card" style={{ marginBottom: "1rem" }}>
          <div className="admin-card-heading">
            <div>
              <h2>Ajuste de inventario</h2>
              <p>Selecciona sucursal/producto, carga lotes y ajusta un lote específico. No se permiten ajustes normales sobre lotes VENCIDOS o BLOQUEADOS.</p>
            </div>
          </div>
          {mensajeAjuste && <p className="form-status" role="status">{mensajeAjuste}</p>}
          {errorAjuste && <p className="form-status" role="alert">{errorAjuste}</p>}
          <form className="data-form" onSubmit={onSubmitAjuste}>
            <div className="admin-form-grid">
              <label>Sucursal *
                <select value={ajusteSucursalId} onChange={(e) => { setAjusteSucursalId(e.target.value); setAjusteLoteId(""); setAjusteLotes([]); }} required disabled={cargandoBase}>
                  <option value="">Selecciona sucursal</option>
                  {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
              </label>
              <label>Producto *
                <select value={ajusteProductoId} onChange={(e) => { setAjusteProductoId(e.target.value); setAjusteLoteId(""); setAjusteLotes([]); }} required disabled={cargandoBase}>
                  <option value="">Selecciona producto</option>
                  {productos.map((p) => <option key={p.id} value={p.id}>{p.codigo} - {p.nombre}</option>)}
                </select>
              </label>
              <label>Lote a ajustar *
                <select value={ajusteLoteId} onChange={(e) => setAjusteLoteId(e.target.value)} required disabled={cargandoLotesAjuste || !ajusteSucursalId || !ajusteProductoId}>
                  <option value="">{cargandoLotesAjuste ? "Cargando lotes..." : "Selecciona un lote"}</option>
                  {ajusteLotes.map((l) => (
                    <option key={l.id} value={l.id}>#{l.id} - {l.numero_lote} | actual: {l.cantidad_actual} | vence: {String(l.fecha_vencimiento).slice(0, 10)} | {l.estado}</option>
                  ))}
                </select>
              </label>
              <label>Tipo *
                <select value={ajusteTipo} onChange={(e) => setAjusteTipo(e.target.value as AdjustType)}>
                  <option value="AJUSTE_POSITIVO">Ajuste positivo</option>
                  <option value="AJUSTE_NEGATIVO">Ajuste negativo</option>
                </select>
              </label>
              <label>Cantidad *<input type="number" min="1" step="1" value={ajusteCantidad} onChange={(e) => setAjusteCantidad(e.target.value)} required /></label>
              <label>Motivo *<input value={ajusteMotivo} onChange={(e) => setAjusteMotivo(e.target.value)} maxLength={255} placeholder="Motivo del ajuste" required /></label>
            </div>
            <div className="admin-action-group" style={{ marginTop: "1rem" }}>
              <button className="button-secondary" type="button" onClick={() => void cargarLotesParaAjuste()} disabled={cargandoLotesAjuste || !ajusteSucursalId || !ajusteProductoId}>
                {cargandoLotesAjuste ? "Cargando lotes..." : "Cargar lotes"}
              </button>
              <button className="button-primary" type="submit" disabled={guardandoAjuste || cargandoBase}>
                {guardandoAjuste ? "Registrando ajuste..." : "Registrar ajuste"}
              </button>
            </div>
          </form>
          {ajusteSucursalId && ajusteProductoId && !cargandoLotesAjuste && ajusteLotes.length === 0 && (
            <p className="form-status" role="status">No hay lotes DISPONIBLES/AGOTADOS para la selección (o no se han cargado).</p>
          )}
        </section>
      )}

      {tab === "alertas" && (
        <>
          <section className="admin-card" style={{ marginBottom: "1rem" }}>
            <div className="admin-card-heading admin-table-heading">
              <div>
                <h2>Productos próximos a vencer</h2>
                <p>Revisa los lotes que requieren atención según el rango de días seleccionado.</p>
              </div>
              <div className="admin-action-group" style={{ alignItems: "end" }}>
                <label style={{ display: "grid", gap: 4, fontSize: "0.78rem", fontWeight: 600, color: "var(--color-text-muted)" }}>
                  Días a consultar
                  <input type="number" min="1" step="1" value={diasVencimiento} onChange={(e) => setDiasVencimiento(e.target.value)} placeholder="Días" style={{ width: 120 }} />
                </label>
                <button className="button-secondary" type="button" onClick={() => void cargarAlertas(Number(diasVencimiento) || 90)} disabled={cargandoAlertas}>Consultar alertas</button>
              </div>
            </div>
            {errorAlertas && <p className="form-status" role="alert">{errorAlertas}</p>}
            {cargandoAlertas ? <p>Cargando alertas...</p> : (
              <AdminTable
                rows={alertasVencimientoFiltradas}
                columns={[
                  { label: "Producto", render: (a: ExpiringLotAlert) => `${a.codigo ?? "-"} - ${a.producto ?? "Producto"}` },
                  { label: "Lote", render: (a: ExpiringLotAlert) => a.numero_lote ?? "-" },
                  { label: "Sucursal", render: (a: ExpiringLotAlert) => a.sucursal ?? "-" },
                  { label: "Vence", render: (a: ExpiringLotAlert) => a.fecha_vencimiento ? String(a.fecha_vencimiento).slice(0, 10) : "-" },
                  { label: "Días para vencer", render: (a: ExpiringLotAlert) => (a.dias_para_vencer === 0 || a.dias_para_vencer) ? a.dias_para_vencer : "-" },
                  { label: "Cantidad", render: (a: ExpiringLotAlert) => a.cantidad_actual ?? "-" },
                ]}
                emptyMessage="No hay alertas de vencimiento para el criterio consultado."
              />
            )}
          </section>

          <section className="admin-card">
            <div className="admin-card-heading admin-table-heading">
              <div>
                <h2>Alertas de stock mínimo</h2>
                <p>Productos cuya disponibilidad actual está en el nivel mínimo o por debajo de él.</p>
              </div>
              <label className="admin-search">
                <span className="sr-only">Filtrar alertas</span>
                <input type="search" value={filtroAlertas} onChange={(e) => setFiltroAlertas(e.target.value)} placeholder="Filtrar por producto/sucursal/lote..." />
              </label>
            </div>
            {cargandoAlertas ? <p>Cargando alertas...</p> : (
              <AdminTable
                rows={alertasStockFiltradas}
                columns={[
                  { label: "Producto", render: (a: LowStockAlert) => `${a.codigo} - ${a.producto}` },
                  { label: "Sucursal", render: (a: LowStockAlert) => a.sucursal },
                  { label: "Stock disponible", render: (a: LowStockAlert) => Number(a.stock_disponible) },
                  { label: "Stock mínimo", render: (a: LowStockAlert) => Number(a.stock_minimo) },
                ]}
                emptyMessage="No hay alertas de stock mínimo."
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}


