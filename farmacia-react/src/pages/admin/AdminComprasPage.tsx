import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminTable from "../../components/AdminTable";
import { createSupplier, deleteSupplier, fetchSuppliers, updateSupplier } from "../../api/catalog";
import { fetchProducts } from "../../api/catalog";
import {
  cancelPurchasePayment,
  confirmPurchasePayment,
  createPurchase,
  createPurchasePayment,
  fetchBranches,
  fetchPurchaseById,
  fetchPurchasePayments,
  fetchPurchases,
  type Branch,
  type Purchase,
  type PurchasePaymentsResponse,
} from "../../api/inventory";
import type { Producto, Proveedor } from "../../types/types";

type SupplierForm = {
  nombre: string; nit_ci: string; contacto: string; telefono: string; correo_electronico: string; direccion: string; activo: boolean;
};
const emptySupplier: SupplierForm = { nombre: "", nit_ci: "", contacto: "", telefono: "", correo_electronico: "", direccion: "", activo: true };

type PurchaseLine = { producto_id: string; cantidad: string; costo_unitario: string; numero_lote: string; fecha_fabricacion: string; fecha_vencimiento: string; precio_venta: string; };
const emptyLine = (): PurchaseLine => ({ producto_id: "", cantidad: "1", costo_unitario: "", numero_lote: "", fecha_fabricacion: "", fecha_vencimiento: "", precio_venta: "" });
const todayIso = () => new Date().toISOString().slice(0, 10);

export function AdminComprasPage() {
  const [tab, setTab] = useState<"compras" | "proveedores">("compras");

  // proveedores
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [busquedaProv, setBusquedaProv] = useState("");
  const [formProvAbierto, setFormProvAbierto] = useState(false);
  const [editandoProv, setEditandoProv] = useState<Proveedor | null>(null);
  const [formProv, setFormProv] = useState<SupplierForm>(emptySupplier);
  const [cargandoProv, setCargandoProv] = useState(true);
  const [guardandoProv, setGuardandoProv] = useState(false);
  const [msgProv, setMsgProv] = useState("");
  const [errProv, setErrProv] = useState("");

  // compras
  const [compras, setCompras] = useState<Purchase[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [sucursales, setSucursales] = useState<Branch[]>([]);
  const [cargandoCompras, setCargandoCompras] = useState(true);
  const [guardandoCompra, setGuardandoCompra] = useState(false);
  const [msgCompra, setMsgCompra] = useState("");
  const [errCompra, setErrCompra] = useState("");
  const [formCompraAbierto, setFormCompraAbierto] = useState(false);
  const [detalleCompra, setDetalleCompra] = useState<Purchase | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [pagosCompra, setPagosCompra] = useState<PurchasePaymentsResponse | null>(null);
  const [cargandoPagos, setCargandoPagos] = useState(false);
  const [guardandoPago, setGuardandoPago] = useState(false);
  const [msgPago, setMsgPago] = useState("");
  const [errPago, setErrPago] = useState("");
  const [pagoForm, setPagoForm] = useState({ monto: "", metodo: "EFECTIVO" as "EFECTIVO" | "TRANSFERENCIA" | "QR" | "TARJETA" | "OTRO", fecha_pago: "", referencia: "", observaciones: "" });
  const [sucursalId, setSucursalId] = useState("1");
  const [proveedorId, setProveedorId] = useState("");
  const [numeroDocumento, setNumeroDocumento] = useState("");
  const [fechaCompra, setFechaCompra] = useState(todayIso());
  const [observaciones, setObservaciones] = useState("");
  const [lineas, setLineas] = useState<PurchaseLine[]>([emptyLine()]);

  const cargarProveedores = useCallback(async () => {
    setCargandoProv(true); setErrProv("");
    try { setProveedores(await fetchSuppliers(true)); }
    catch (err) { setErrProv(err instanceof Error ? err.message : "No se pudieron cargar los proveedores."); }
    finally { setCargandoProv(false); }
  }, []);

  const cargarCompras = useCallback(async () => {
    setCargandoCompras(true); setErrCompra("");
    try { setCompras(await fetchPurchases()); }
    catch (err) { setErrCompra(err instanceof Error ? err.message : "No se pudieron cargar las compras."); }
    finally { setCargandoCompras(false); }
  }, []);

  const cargarProductos = useCallback(async () => {
    try { setProductos(await fetchProducts({ includeInactive: false })); } catch { /* silencioso */ }
  }, []);
  const cargarSucursales = useCallback(async () => {
    try {
      const data = await fetchBranches();
      setSucursales(data);
      if (data.length > 0) setSucursalId(String(data[0].id));
    } catch {
      /* si no hay endpoint/listado, se mantiene valor manual */
    }
  }, []);

  useEffect(() => { void cargarProveedores(); void cargarCompras(); void cargarProductos(); void cargarSucursales(); }, [cargarProveedores, cargarCompras, cargarProductos, cargarSucursales]);

  // proveedores handlers
  function abrirCrearProv() { setEditandoProv(null); setFormProv(emptySupplier); setFormProvAbierto(true); setMsgProv(""); setErrProv(""); }
  function abrirEditarProv(p: Proveedor) { setEditandoProv(p); setFormProv({ nombre: p.nombre, nit_ci: p.nit_ci ?? "", contacto: p.contacto ?? "", telefono: p.telefono ?? "", correo_electronico: p.correo_electronico ?? "", direccion: p.direccion ?? "", activo: p.activo }); setFormProvAbierto(true); setMsgProv(""); setErrProv(""); }
  async function guardarProv(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsgProv(""); setErrProv("");
    if (!formProv.nombre.trim()) { setErrProv("El nombre es obligatorio."); return; }
    setGuardandoProv(true);
    try {
      const payload = { nombre: formProv.nombre.trim(), nit_ci: formProv.nit_ci.trim() || null, contacto: formProv.contacto.trim() || null, telefono: formProv.telefono.trim() || null, correo_electronico: formProv.correo_electronico.trim() || null, direccion: formProv.direccion.trim() || null, activo: formProv.activo };
      if (editandoProv) { await updateSupplier(editandoProv.id, payload); setMsgProv("Proveedor actualizado correctamente."); }
      else { await createSupplier(payload); setMsgProv("Proveedor creado correctamente."); }
      setFormProvAbierto(false); setEditandoProv(null); setFormProv(emptySupplier); await cargarProveedores();
    } catch (err) { setErrProv(err instanceof Error ? err.message : "No se pudo guardar el proveedor."); }
    finally { setGuardandoProv(false); }
  }
  async function toggleProv(p: Proveedor) {
    setMsgProv(""); setErrProv("");
    if (p.activo && !window.confirm(`¿Desactivar el proveedor "${p.nombre}"?`)) return;
    try {
      if (p.activo) { await deleteSupplier(p.id); setMsgProv(`Proveedor "${p.nombre}" desactivado.`); }
      else { await updateSupplier(p.id, { nombre: p.nombre, nit_ci: p.nit_ci, contacto: p.contacto, telefono: p.telefono, correo_electronico: p.correo_electronico, direccion: p.direccion, activo: true }); setMsgProv(`Proveedor "${p.nombre}" activado.`); }
      await cargarProveedores();
    } catch (err) { setErrProv(err instanceof Error ? err.message : "No se pudo cambiar el estado."); }
  }

  // compras handlers
  function actualizarLinea(i: number, patch: Partial<PurchaseLine>) { setLineas((prev) => prev.map((l, idx) => idx === i ? { ...l, ...patch } : l)); }
  function agregarLinea() { setLineas((prev) => [...prev, emptyLine()]); }
  function quitarLinea(i: number) { setLineas((prev) => prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i)); }
  const totalEstimado = lineas.reduce((sum, l) => sum + (Number(l.cantidad || 0) * Number(l.costo_unitario || 0)), 0);

  async function cargarPagosCompra(id: number) {
    setCargandoPagos(true); setErrPago("");
    try {
      const data = await fetchPurchasePayments(id);
      setPagosCompra(data);
    } catch (err) {
      setPagosCompra(null);
      setErrPago(err instanceof Error ? err.message : "No se pudieron cargar los pagos de la compra.");
    } finally {
      setCargandoPagos(false);
    }
  }

  async function verDetalleCompra(id: number) {
    setCargandoDetalle(true); setErrCompra(""); setMsgPago(""); setErrPago("");
    try {
      const detalle = await fetchPurchaseById(id);
      setDetalleCompra(detalle);
      await cargarPagosCompra(id);
    }
    catch (err) { setErrCompra(err instanceof Error ? err.message : "No se pudo cargar el detalle de la compra."); }
    finally { setCargandoDetalle(false); }
  }

  async function registrarPagoCompra(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!detalleCompra) return;
    setMsgPago(""); setErrPago("");
    const monto = Number(pagoForm.monto);
    if (!Number.isFinite(monto) || monto <= 0) { setErrPago("El monto debe ser mayor a 0."); return; }
    setGuardandoPago(true);
    try {
      await createPurchasePayment(detalleCompra.id, {
        monto,
        metodo: pagoForm.metodo,
        fecha_pago: pagoForm.fecha_pago ? new Date(pagoForm.fecha_pago).toISOString() : undefined,
        referencia: pagoForm.referencia.trim() || undefined,
        observaciones: pagoForm.observaciones.trim() || undefined,
      });
      setMsgPago("Pago registrado como PENDIENTE.");
      setPagoForm({ monto: "", metodo: "EFECTIVO", fecha_pago: "", referencia: "", observaciones: "" });
      await cargarPagosCompra(detalleCompra.id);
      await cargarCompras();
      const refreshed = await fetchPurchaseById(detalleCompra.id);
      setDetalleCompra(refreshed);
    } catch (err) {
      setErrPago(err instanceof Error ? err.message : "No se pudo registrar el pago.");
    } finally {
      setGuardandoPago(false);
    }
  }

  async function confirmarPago(pagoId: number) {
    if (!detalleCompra) return;
    if (!window.confirm("¿Confirmar este pago? Se descontará del saldo pendiente de la compra.")) return;
    setMsgPago(""); setErrPago("");
    try {
      await confirmPurchasePayment(pagoId);
      setMsgPago("Pago confirmado.");
      await cargarPagosCompra(detalleCompra.id);
      await cargarCompras();
      setDetalleCompra(await fetchPurchaseById(detalleCompra.id));
    } catch (err) {
      setErrPago(err instanceof Error ? err.message : "No se pudo confirmar el pago.");
    }
  }

  async function anularPago(pagoId: number) {
    if (!detalleCompra) return;
    if (!window.confirm("¿Anular este pago pendiente?")) return;
    setMsgPago(""); setErrPago("");
    try {
      await cancelPurchasePayment(pagoId);
      setMsgPago("Pago anulado.");
      await cargarPagosCompra(detalleCompra.id);
      await cargarCompras();
      setDetalleCompra(await fetchPurchaseById(detalleCompra.id));
    } catch (err) {
      setErrPago(err instanceof Error ? err.message : "No se pudo anular el pago.");
    }
  }

  async function guardarCompra(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsgCompra(""); setErrCompra("");
    const suc = Number(sucursalId); const prov = Number(proveedorId);
    if (!Number.isInteger(suc) || suc < 1) { setErrCompra("Sucursal inválida."); return; }
    if (!Number.isInteger(prov) || prov < 1) { setErrCompra("Selecciona un proveedor."); return; }
    if (!fechaCompra) { setErrCompra("La fecha de compra es obligatoria."); return; }
    const detalles = lineas.map((l) => ({
      producto_id: Number(l.producto_id),
      cantidad: Number(l.cantidad),
      costo_unitario: Number(l.costo_unitario),
      numero_lote: l.numero_lote.trim(),
      fecha_fabricacion: l.fecha_fabricacion || undefined,
      fecha_vencimiento: l.fecha_vencimiento,
      precio_venta: l.precio_venta.trim() ? Number(l.precio_venta) : undefined,
    }));
    for (const [idx, d] of detalles.entries()) {
      if (!Number.isInteger(d.producto_id) || d.producto_id < 1) return setErrCompra(`Línea ${idx + 1}: selecciona un producto.`);
      if (!Number.isInteger(d.cantidad) || d.cantidad < 1) return setErrCompra(`Línea ${idx + 1}: cantidad inválida.`);
      if (!Number.isFinite(d.costo_unitario) || d.costo_unitario < 0) return setErrCompra(`Línea ${idx + 1}: costo inválido.`);
      if (!d.numero_lote) return setErrCompra(`Línea ${idx + 1}: el número de lote es obligatorio.`);
      if (!d.fecha_vencimiento) return setErrCompra(`Línea ${idx + 1}: la fecha de vencimiento es obligatoria.`);
      if (d.precio_venta !== undefined && (!Number.isFinite(d.precio_venta) || d.precio_venta < 0)) return setErrCompra(`Línea ${idx + 1}: precio de venta inválido.`);
    }

    const proveedorNombre = proveedores.find((p) => p.id === prov)?.nombre ?? `#${prov}`;
    const sucursalNombre = sucursales.find((s) => s.id === suc)?.nombre ?? `#${suc}`;
    const resumen = detalles.map((d) => {
      const prod = productos.find((p) => p.id === d.producto_id);
      return `- ${prod ? `${prod.codigo} ${prod.nombre}` : `Producto ${d.producto_id}`}: ${d.cantidad} x Bs ${d.costo_unitario.toFixed(2)} (lote ${d.numero_lote})`;
    }).join("\n");
    const ok = window.confirm(
      `Confirmar registro de compra\n\nProveedor: ${proveedorNombre}\nSucursal: ${sucursalNombre}\nFecha: ${fechaCompra}\nDocumento: ${numeroDocumento.trim() || "-"}\n\n${resumen}\n\nTotal estimado: Bs ${totalEstimado.toFixed(2)}\n\nSe crearán la compra, los lotes y los movimientos de entrada. ¿Continuar?`
    );
    if (!ok) return;

    setGuardandoCompra(true);
    try {
      await createPurchase({ sucursal_id: suc, proveedor_id: prov, numero_documento: numeroDocumento.trim() || undefined, fecha_compra: fechaCompra, observaciones: observaciones.trim() || undefined, detalles });
      setMsgCompra("Compra registrada correctamente. Se generaron los lotes y movimientos de entrada.");
      setFormCompraAbierto(false); setProveedorId(""); setNumeroDocumento(""); setFechaCompra(todayIso()); setObservaciones(""); setLineas([emptyLine()]); setDetalleCompra(null);
      await cargarCompras();
    } catch (err) { setErrCompra(err instanceof Error ? err.message : "No se pudo registrar la compra."); }
    finally { setGuardandoCompra(false); }
  }

  const proveedoresActivos = proveedores.filter((p) => p.activo);
  const provPorId = new Map(proveedores.map((p) => [p.id, p.nombre]));
  const sucPorId = new Map(sucursales.map((s) => [s.id, s.nombre]));
  const comprasFiltradas = compras;
  const proveedoresFiltrados = proveedores.filter((p) => `${p.id} ${p.nombre} ${p.nit_ci ?? ""} ${p.contacto ?? ""}`.toLocaleLowerCase("es").includes(busquedaProv.toLocaleLowerCase("es").trim()));

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Compras y proveedores</h1>
          <p>Registra compras y administra proveedores desde un solo lugar, con control de detalle por lote.</p>
        </div>
        <div className="admin-action-group">
          <button className={tab === "compras" ? "button-primary" : "button-secondary"} type="button" onClick={() => setTab("compras")}>Compras</button>
          <button className={tab === "proveedores" ? "button-primary" : "button-secondary"} type="button" onClick={() => setTab("proveedores")}>Proveedores</button>
        </div>
      </div>

      {tab === "compras" && (
        <>
          {msgCompra && <p className="form-status" role="status">{msgCompra}</p>}
          {errCompra && <p className="form-status" role="alert">{errCompra}</p>}
          {errProv && <p className="form-status" role="alert">Proveedores: {errProv}</p>}
          <div className="admin-action-group" style={{ marginBottom: "1rem" }}>
            <button className="button-primary" type="button" onClick={() => { setFormCompraAbierto((v) => !v); setMsgCompra(""); setErrCompra(""); }}>
              {formCompraAbierto ? "Cerrar formulario" : "Registrar compra"}
            </button>
            <button className="button-secondary" type="button" onClick={() => void cargarProveedores()} disabled={cargandoProv}>
              {cargandoProv ? "Cargando proveedores..." : "Actualizar proveedores"}
            </button>
          </div>

          {!cargandoProv && !errProv && proveedoresActivos.length === 0 && (
            <p className="form-status" role="alert">
              No hay proveedores activos registrados. Registra uno en la pestaña "Proveedores" para poder asociar la compra.
              {" "}
              <button type="button" className="admin-toggle-button" onClick={() => setTab("proveedores")}>Ir a Proveedores</button>
            </p>
          )}

          {formCompraAbierto && (
            <form className="admin-card data-form admin-create-form" onSubmit={guardarCompra}>
              <h2>Nueva compra</h2>
              <div className="admin-form-grid">
                <label>Sucursal *
                  {sucursales.length > 0 ? (
                    <select value={sucursalId} onChange={(e) => setSucursalId(e.target.value)} required>
                      <option value="">Selecciona sucursal</option>
                      {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                    </select>
                  ) : (
                    <input type="number" min="1" value={sucursalId} onChange={(e) => setSucursalId(e.target.value)} required />
                  )}
                </label>
                <label>Proveedor *
                  <select value={proveedorId} onChange={(e) => setProveedorId(e.target.value)} required disabled={cargandoProv}>
                    <option value="">{cargandoProv ? "Cargando proveedores..." : "Selecciona proveedor"}</option>
                    {proveedoresActivos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </select>
                </label>
                <label>Fecha de compra *<input type="date" value={fechaCompra} onChange={(e) => setFechaCompra(e.target.value)} required /></label>
                <label>Número documento<input value={numeroDocumento} onChange={(e) => setNumeroDocumento(e.target.value)} maxLength={60} placeholder="Ej: FAC-001" /></label>
                <label>Observaciones<input value={observaciones} onChange={(e) => setObservaciones(e.target.value)} maxLength={500} /></label>
              </div>

              <h3>Detalle de productos/lotes</h3>
              <p style={{ marginTop: 0 }}>Selecciona solo productos existentes del catálogo. No se crean productos nuevos desde esta pantalla.</p>
              {lineas.map((l, i) => (
                <div key={i} className="admin-form-grid" style={{ border: "1px solid #e5e7eb", padding: "0.75rem", borderRadius: 8, marginBottom: "0.75rem" }}>
                  <label>Producto *<select value={l.producto_id} onChange={(e) => actualizarLinea(i, { producto_id: e.target.value })} required>
                    <option value="">Selecciona producto</option>
                    {productos.map((p) => <option key={p.id} value={p.id}>{p.codigo} - {p.nombre}</option>)}
                  </select></label>
                  <label>Cantidad *<input type="number" min="1" step="1" value={l.cantidad} onChange={(e) => actualizarLinea(i, { cantidad: e.target.value })} required /></label>
                  <label>Costo unitario (Bs) *<input type="number" min="0" step="0.01" value={l.costo_unitario} onChange={(e) => actualizarLinea(i, { costo_unitario: e.target.value })} required /></label>
                  <label>Precio venta (Bs, opcional)<input type="number" min="0" step="0.01" value={l.precio_venta} onChange={(e) => actualizarLinea(i, { precio_venta: e.target.value })} placeholder="Solo si deseas actualizar" /></label>
                  <label>Número de lote *<input value={l.numero_lote} onChange={(e) => actualizarLinea(i, { numero_lote: e.target.value })} maxLength={80} required /></label>
                  <label>Fecha fabricación<input type="date" value={l.fecha_fabricacion} onChange={(e) => actualizarLinea(i, { fecha_fabricacion: e.target.value })} /></label>
                  <label>Fecha vencimiento *<input type="date" value={l.fecha_vencimiento} onChange={(e) => actualizarLinea(i, { fecha_vencimiento: e.target.value })} required /></label>
                  <div style={{ display: "flex", alignItems: "end" }}>
                    <button type="button" className="button-secondary" onClick={() => quitarLinea(i)} disabled={lineas.length === 1}>Quitar</button>
                  </div>
                </div>
              ))}
              <div className="admin-action-group" style={{ marginBottom: "1rem" }}>
                <button type="button" className="button-secondary" onClick={agregarLinea}>Agregar producto</button>
                <span>Total estimado: <strong>Bs {totalEstimado.toFixed(2)}</strong> (el backend valida y calcula el total)</span>
              </div>
              <button className="button-primary" type="submit" disabled={guardandoCompra}>{guardandoCompra ? "Registrando..." : "Revisar y registrar compra"}</button>
            </form>
          )}

          {detalleCompra && (
            <section className="admin-card" style={{ marginBottom: "1rem" }}>
              <div className="admin-card-heading">
                <h2>Detalle de compra #{detalleCompra.id}</h2>
                <button className="button-secondary" type="button" onClick={() => { setDetalleCompra(null); setPagosCompra(null); setMsgPago(""); setErrPago(""); }}>Cerrar</button>
              </div>
              <p><strong>Proveedor:</strong> {detalleCompra.proveedor?.nombre ?? provPorId.get(Number(detalleCompra.proveedor_id)) ?? detalleCompra.proveedor_id}</p>
              <p><strong>Sucursal:</strong> {detalleCompra.sucursal?.nombre ?? sucPorId.get(Number(detalleCompra.sucursal_id)) ?? detalleCompra.sucursal_id}</p>
              <p><strong>Documento:</strong> {detalleCompra.numero_documento || "-"}</p>
              <p><strong>Fecha:</strong> {new Date(detalleCompra.fecha_compra).toLocaleString("es-BO")}</p>
              <p><strong>Estado:</strong> {detalleCompra.estado}</p>
              <p><strong>Subtotal:</strong> Bs {Number(detalleCompra.subtotal).toFixed(2)}</p>
              <p><strong>Total:</strong> Bs {Number(detalleCompra.total).toFixed(2)}</p>
              <p><strong>Observaciones:</strong> {detalleCompra.observaciones || "-"}</p>

              <h3 style={{ marginTop: "1rem" }}>Productos / lotes</h3>
              {cargandoDetalle ? <p>Cargando detalle...</p> : (
                <AdminTable
                  rows={detalleCompra.detalles ?? []}
                  columns={[
                    { label: "Producto", render: (d: any) => d.producto ? `${d.producto.codigo} - ${d.producto.nombre}` : d.producto_id },
                    { label: "Cantidad", render: (d: any) => d.cantidad },
                    { label: "Costo unit.", render: (d: any) => `Bs ${Number(d.costo_unitario).toFixed(2)}` },
                    { label: "Subtotal", render: (d: any) => `Bs ${Number(d.subtotal).toFixed(2)}` },
                    { label: "Lote", render: (d: any) => d.lote?.numero_lote || "-" },
                    { label: "F. fabricación", render: (d: any) => d.lote?.fecha_fabricacion ? String(d.lote.fecha_fabricacion).slice(0, 10) : "-" },
                    { label: "F. vencimiento", render: (d: any) => d.lote?.fecha_vencimiento ? String(d.lote.fecha_vencimiento).slice(0, 10) : "-" },
                  ]}
                  emptyMessage="No hay líneas de detalle disponibles."
                />
              )}

              <hr style={{ margin: "1rem 0" }} />
              <h3>Pagos al proveedor</h3>
              {msgPago && <p className="form-status" role="status">{msgPago}</p>}
              {errPago && <p className="form-status" role="alert">{errPago}</p>}
              {(() => {
                const resumen = pagosCompra ?? (detalleCompra.pago_resumen ? {
                  compra_id: detalleCompra.id,
                  total_compra: Number(detalleCompra.total),
                  total_pagado: detalleCompra.pago_resumen.total_pagado,
                  saldo_pendiente: detalleCompra.pago_resumen.saldo_pendiente,
                  estado_pago: detalleCompra.pago_resumen.estado_pago,
                  disponible: detalleCompra.pago_resumen.disponible,
                  pagos: [],
                } : null);
                return resumen ? (
                  <div className="admin-form-grid" style={{ marginBottom: "1rem" }}>
                    <p><strong>Total compra:</strong> Bs {Number(resumen.total_compra).toFixed(2)}</p>
                    <p><strong>Total pagado (confirmado):</strong> Bs {Number(resumen.total_pagado).toFixed(2)}</p>
                    <p><strong>Saldo pendiente:</strong> Bs {Number(resumen.saldo_pendiente).toFixed(2)}</p>
                    <p><strong>Estado de pago:</strong> {resumen.estado_pago}</p>
                  </div>
                ) : <p>Cargando resumen de pagos...</p>;
              })()}

              <form className="data-form" onSubmit={registrarPagoCompra} style={{ marginBottom: "1rem" }}>
                <h4 style={{ marginBottom: "0.5rem" }}>Registrar pago</h4>
                <div className="admin-form-grid">
                  <label>Monto (Bs) *<input type="number" min="0.01" step="0.01" value={pagoForm.monto} onChange={(e) => setPagoForm((s) => ({ ...s, monto: e.target.value }))} required /></label>
                  <label>Método *
                    <select value={pagoForm.metodo} onChange={(e) => setPagoForm((s) => ({ ...s, metodo: e.target.value as any }))}>
                      <option value="EFECTIVO">EFECTIVO</option>
                      <option value="TRANSFERENCIA">TRANSFERENCIA</option>
                      <option value="QR">QR</option>
                      <option value="TARJETA">TARJETA</option>
                      <option value="OTRO">OTRO</option>
                    </select>
                  </label>
                  <label>Fecha de pago<input type="datetime-local" value={pagoForm.fecha_pago} onChange={(e) => setPagoForm((s) => ({ ...s, fecha_pago: e.target.value }))} /></label>
                  <label>Referencia<input value={pagoForm.referencia} onChange={(e) => setPagoForm((s) => ({ ...s, referencia: e.target.value }))} maxLength={120} /></label>
                  <label>Observaciones<input value={pagoForm.observaciones} onChange={(e) => setPagoForm((s) => ({ ...s, observaciones: e.target.value }))} maxLength={500} /></label>
                </div>
                <div className="admin-action-group" style={{ marginTop: "0.75rem" }}>
                  <button className="button-primary" type="submit" disabled={guardandoPago || cargandoPagos}>{guardandoPago ? "Guardando..." : "Registrar pago (pendiente)"}</button>
                  <button className="button-secondary" type="button" onClick={() => void cargarPagosCompra(detalleCompra.id)} disabled={cargandoPagos}>Actualizar pagos</button>
                </div>
                <p style={{ fontSize: 12, color: "#6b7280", marginTop: "0.5rem" }}>Los pagos se registran como pendientes y solo los confirmados descuentan del saldo.</p>
              </form>

              <h4>Historial de pagos</h4>
              {cargandoPagos ? <p>Cargando pagos...</p> : (
                <AdminTable
                  rows={pagosCompra?.pagos ?? []}
                  columns={[
                    { label: "Fecha", render: (p: any) => p.fecha_pago ? new Date(p.fecha_pago).toLocaleString("es-BO") : "-" },
                    { label: "Monto", render: (p: any) => `Bs ${Number(p.monto).toFixed(2)}` },
                    { label: "Método", render: (p: any) => p.metodo },
                    { label: "Referencia", render: (p: any) => p.referencia || "-" },
                    { label: "Estado", render: (p: any) => p.estado },
                    { label: "Observaciones", render: (p: any) => p.observaciones || "-" },
                    { label: "Acción", render: (p: any) => (
                      <div className="admin-action-group">
                        <button className="admin-toggle-button" type="button" disabled={p.estado !== "PENDIENTE"} onClick={() => void confirmarPago(p.id)}>Confirmar</button>
                        <button className="admin-toggle-button" type="button" disabled={p.estado !== "PENDIENTE"} onClick={() => void anularPago(p.id)}>Anular</button>
                      </div>
                    )},
                  ]}
                  emptyMessage="No hay pagos registrados para esta compra."
                />
              )}
            </section>
          )}
          <section className="admin-card">
            <div className="admin-card-heading admin-table-heading">
              <div><h2>Compras registradas</h2><p>{compras.length} compras.</p></div>
            </div>
            {cargandoCompras ? <p>Cargando compras...</p> : (
              <AdminTable
                rows={comprasFiltradas}
                columns={[
                  { label: "ID", render: (c: Purchase) => c.id },
                  { label: "Fecha", render: (c: Purchase) => new Date(c.fecha_compra).toLocaleDateString("es-BO") },
                  { label: "Proveedor", render: (c: Purchase) => c.proveedor?.nombre ?? provPorId.get(Number(c.proveedor_id)) ?? c.proveedor_id },
                  { label: "Sucursal", render: (c: Purchase) => c.sucursal?.nombre ?? sucPorId.get(Number(c.sucursal_id)) ?? c.sucursal_id },
                  { label: "Documento", render: (c: Purchase) => c.numero_documento || "-" },
                  { label: "Estado", render: (c: Purchase) => c.estado },
                  { label: "Total", render: (c: Purchase) => `Bs ${Number(c.total).toFixed(2)}` },
                  { label: "Estado pago", render: (c: Purchase) => c.pago_resumen?.estado_pago ?? "PENDIENTE" },
                  { label: "Saldo", render: (c: Purchase) => c.pago_resumen ? `Bs ${Number(c.pago_resumen.saldo_pendiente).toFixed(2)}` : "-" },
                  { label: "Acción", render: (c: Purchase) => <button className="admin-toggle-button" type="button" onClick={() => void verDetalleCompra(c.id)} disabled={cargandoDetalle}>{cargandoDetalle ? "Cargando..." : "Ver detalle"}</button> },
                ]}
                emptyMessage="No hay compras registradas."
              />
            )}
          </section>
        </>
      )}

      {tab === "proveedores" && (
        <>
          {msgProv && <p className="form-status" role="status">{msgProv}</p>}
          {errProv && <p className="form-status" role="alert">{errProv}</p>}
          <div className="admin-action-group" style={{ marginBottom: "1rem" }}>
            <button className="button-primary" type="button" onClick={() => { if (formProvAbierto && !editandoProv) setFormProvAbierto(false); else abrirCrearProv(); }}>
              {formProvAbierto && !editandoProv ? "Cerrar formulario" : "Agregar proveedor"}
            </button>
          </div>
          {formProvAbierto && (
            <form className="admin-card data-form admin-create-form" onSubmit={guardarProv}>
              <h2>{editandoProv ? "Editar proveedor" : "Nuevo proveedor"}</h2>
              <div className="admin-form-grid">
                <label>Nombre *<input value={formProv.nombre} onChange={(e) => setFormProv((s) => ({ ...s, nombre: e.target.value }))} required maxLength={150} /></label>
                <label>NIT/CI<input value={formProv.nit_ci} onChange={(e) => setFormProv((s) => ({ ...s, nit_ci: e.target.value }))} maxLength={30} /></label>
                <label>Contacto<input value={formProv.contacto} onChange={(e) => setFormProv((s) => ({ ...s, contacto: e.target.value }))} maxLength={120} /></label>
                <label>Teléfono<input value={formProv.telefono} onChange={(e) => setFormProv((s) => ({ ...s, telefono: e.target.value }))} maxLength={30} /></label>
                <label>Correo electrónico<input type="email" value={formProv.correo_electronico} onChange={(e) => setFormProv((s) => ({ ...s, correo_electronico: e.target.value }))} maxLength={150} /></label>
                <label>Dirección<input value={formProv.direccion} onChange={(e) => setFormProv((s) => ({ ...s, direccion: e.target.value }))} maxLength={255} /></label>
                <label className="admin-checkbox-field"><input type="checkbox" checked={formProv.activo} onChange={(e) => setFormProv((s) => ({ ...s, activo: e.target.checked }))} />Proveedor activo</label>
              </div>
              <div className="admin-action-group">
                <button className="button-primary" type="submit" disabled={guardandoProv}>{guardandoProv ? "Guardando..." : "Guardar proveedor"}</button>
                <button className="button-secondary" type="button" onClick={() => { setFormProvAbierto(false); setEditandoProv(null); }}>Cancelar</button>
              </div>
            </form>
          )}
          <section className="admin-card">
            <div className="admin-card-heading admin-table-heading">
              <div><h2>Proveedores registrados</h2><p>{proveedores.filter((p) => p.activo).length} activos de {proveedores.length} registrados.</p></div>
              <label className="admin-search"><span className="sr-only">Buscar proveedores</span><input type="search" value={busquedaProv} onChange={(e) => setBusquedaProv(e.target.value)} placeholder="Buscar..." /></label>
            </div>
            {cargandoProv ? <p>Cargando proveedores...</p> : (
              <AdminTable rows={proveedoresFiltrados} columns={[
                { label: "ID", render: (p: Proveedor) => p.id },
                { label: "Nombre", render: (p: Proveedor) => p.nombre },
                { label: "NIT/CI", render: (p: Proveedor) => p.nit_ci || "-" },
                { label: "Contacto", render: (p: Proveedor) => p.contacto || "-" },
                { label: "Teléfono", render: (p: Proveedor) => p.telefono || "-" },
                { label: "Correo", render: (p: Proveedor) => p.correo_electronico || "-" },
                { label: "Estado", render: (p: Proveedor) => <span className={p.activo ? "status-badge active" : "status-badge inactive"}>{p.activo ? "Activo" : "Inactivo"}</span> },
                { label: "Acción", render: (p: Proveedor) => <div className="admin-action-group"><button className="admin-toggle-button" type="button" onClick={() => abrirEditarProv(p)}>Editar</button><button className="admin-toggle-button" type="button" onClick={() => void toggleProv(p)}>{p.activo ? "Desactivar" : "Activar"}</button></div> },
              ]} emptyMessage="No hay proveedores registrados." />
            )}
          </section>
        </>
      )}
    </div>
  );
}


