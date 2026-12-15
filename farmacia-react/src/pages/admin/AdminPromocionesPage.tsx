import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { fetchCustomers, type CustomerRecord } from "../../api/customers";
import {
  activatePromoCode,
  activatePromotion,
  createPromoCode,
  createPromotion,
  deactivatePromoCode,
  deactivatePromotion,
  fetchCustomerPoints,
  fetchCustomerPointsHistory,
  fetchPromoCodes,
  fetchPromotionsAdmin,
  updatePromotion,
  type PointTransactionRecord,
  type PointsBalance,
  type PromoCodePayload,
  type PromoCodeRecord,
  type PromotionPayload,
  type PromotionRecord,
  type PromotionScope,
  type PromotionType,
} from "../../api/promotions";

type PromoForm = {
  nombre: string;
  descripcion: string;
  tipo: PromotionType;
  aplica_a: PromotionScope;
  valor: string;
  fecha_inicio: string;
  fecha_fin: string;
  compra_minima: string;
  aplica_esenciales: boolean;
  uso_maximo: string;
  activo: boolean;
};

const emptyPromoForm: PromoForm = {
  nombre: "",
  descripcion: "",
  tipo: "PORCENTAJE",
  aplica_a: "TODOS",
  valor: "",
  fecha_inicio: "",
  fecha_fin: "",
  compra_minima: "0",
  aplica_esenciales: false,
  uso_maximo: "",
  activo: true,
};

type CodeForm = {
  promocion_id: string;
  codigo: string;
  limite_usos: string;
  fecha_inicio: string;
  fecha_fin: string;
  activo: boolean;
};

const emptyCodeForm: CodeForm = {
  promocion_id: "",
  codigo: "",
  limite_usos: "",
  fecha_inicio: "",
  fecha_fin: "",
  activo: true,
};

function toDateTimeLocal(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toApiDateTime(value: string): string {
  // datetime-local -> ISO string; backend acepta string y lo convierte con new Date(...)
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toISOString();
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("es-BO", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function estadoPromocion(p: PromotionRecord): { label: string; tone: "ok" | "warn" | "off" } {
  if (!p.activo) return { label: "Inactiva", tone: "off" };
  const now = Date.now();
  const inicio = new Date(p.fecha_inicio).getTime();
  const fin = new Date(p.fecha_fin).getTime();
  if (!Number.isNaN(inicio) && now < inicio) return { label: "Programada", tone: "warn" };
  if (!Number.isNaN(fin) && now > fin) return { label: "Vencida", tone: "warn" };
  return { label: "Vigente", tone: "ok" };
}

function badgeStyle(tone: "ok" | "warn" | "off") {
  if (tone === "ok") return { background: "#e8f5ed", color: "#267345", border: "1px solid #cfe8d8" };
  if (tone === "warn") return { background: "#fff3e0", color: "#9a5b00", border: "1px solid #f3ddb8" };
  return { background: "#fbe9eb", color: "#9b1c2f", border: "1px solid #f2ccd2" };
}

export function AdminPromocionesPage() {
  // Promotions
  const [promos, setPromos] = useState<PromotionRecord[]>([]);
  const [loadingPromos, setLoadingPromos] = useState(true);
  const [promoError, setPromoError] = useState("");
  const [promoMsg, setPromoMsg] = useState("");
  const [savingPromo, setSavingPromo] = useState(false);
  const [editingPromoId, setEditingPromoId] = useState<number | null>(null);
  const [promoForm, setPromoForm] = useState<PromoForm>(emptyPromoForm);

  // Codes
  const [codes, setCodes] = useState<PromoCodeRecord[]>([]);
  const [loadingCodes, setLoadingCodes] = useState(true);
  const [codeError, setCodeError] = useState("");
  const [codeMsg, setCodeMsg] = useState("");
  const [savingCode, setSavingCode] = useState(false);
  const [codeForm, setCodeForm] = useState<CodeForm>(emptyCodeForm);

  // Points
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [pointsBalance, setPointsBalance] = useState<PointsBalance | null>(null);
  const [pointsHistory, setPointsHistory] = useState<PointTransactionRecord[]>([]);
  const [loadingPoints, setLoadingPoints] = useState(false);
  const [pointsError, setPointsError] = useState("");

  const loadPromos = useCallback(async () => {
    setLoadingPromos(true);
    setPromoError("");
    try {
      const data = await fetchPromotionsAdmin();
      setPromos(Array.isArray(data) ? data : []);
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : "No se pudieron cargar las promociones.");
      setPromos([]);
    } finally {
      setLoadingPromos(false);
    }
  }, []);

  const loadCodes = useCallback(async () => {
    setLoadingCodes(true);
    setCodeError("");
    try {
      const data = await fetchPromoCodes();
      setCodes(Array.isArray(data) ? data : []);
    } catch (err) {
      setCodeError(err instanceof Error ? err.message : "No se pudieron cargar los códigos promocionales.");
      setCodes([]);
    } finally {
      setLoadingCodes(false);
    }
  }, []);

  const loadCustomers = useCallback(async () => {
    setLoadingCustomers(true);
    try {
      const data = await fetchCustomers();
      setCustomers(Array.isArray(data) ? data : []);
    } catch {
      setCustomers([]);
    } finally {
      setLoadingCustomers(false);
    }
  }, []);

  useEffect(() => { void loadPromos(); }, [loadPromos]);
  useEffect(() => { void loadCodes(); }, [loadCodes]);
  useEffect(() => { void loadCustomers(); }, [loadCustomers]);

  const promoById = useMemo(() => new Map(promos.map((p) => [p.id, p])), [promos]);

  function startEditPromo(p: PromotionRecord) {
    setEditingPromoId(p.id);
    setPromoMsg("");
    setPromoError("");
    setPromoForm({
      nombre: p.nombre,
      descripcion: p.descripcion ?? "",
      tipo: (p.tipo as PromotionType) || "PORCENTAJE",
      aplica_a: (p.aplica_a as PromotionScope) || "TODOS",
      valor: p.valor ?? "",
      fecha_inicio: toDateTimeLocal(p.fecha_inicio),
      fecha_fin: toDateTimeLocal(p.fecha_fin),
      compra_minima: p.compra_minima ?? "0",
      aplica_esenciales: !!p.aplica_esenciales,
      uso_maximo: p.uso_maximo !== null && p.uso_maximo !== undefined ? String(p.uso_maximo) : "",
      activo: p.activo,
    });
  }

  function cancelEditPromo() {
    setEditingPromoId(null);
    setPromoForm(emptyPromoForm);
  }

  async function submitPromo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPromoError("");
    setPromoMsg("");
    if (!promoForm.nombre.trim() || !promoForm.valor.trim() || !promoForm.fecha_inicio || !promoForm.fecha_fin) {
      setPromoError("Completa nombre, valor, fecha inicio y fecha fin.");
      return;
    }
    const payload: PromotionPayload = {
      nombre: promoForm.nombre.trim(),
      descripcion: promoForm.descripcion.trim() || undefined,
      tipo: promoForm.tipo,
      aplica_a: promoForm.aplica_a,
      valor: promoForm.valor.trim(),
      fecha_inicio: toApiDateTime(promoForm.fecha_inicio),
      fecha_fin: toApiDateTime(promoForm.fecha_fin),
      compra_minima: promoForm.compra_minima.trim() || "0",
      aplica_esenciales: promoForm.aplica_esenciales,
      activo: promoForm.activo,
    };
    if (promoForm.uso_maximo.trim()) {
      const n = Number(promoForm.uso_maximo);
      if (Number.isInteger(n) && n > 0) payload.uso_maximo = n;
    }

    setSavingPromo(true);
    try {
      if (editingPromoId === null) {
        await createPromotion(payload);
        setPromoMsg("Promoción creada correctamente.");
      } else {
        await updatePromotion(editingPromoId, payload);
        setPromoMsg("Promoción actualizada correctamente.");
      }
      cancelEditPromo();
      await loadPromos();
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : "No se pudo guardar la promoción.");
    } finally {
      setSavingPromo(false);
    }
  }

  async function togglePromo(p: PromotionRecord) {
    setPromoError("");
    setPromoMsg("");
    try {
      if (p.activo) {
        await deactivatePromotion(p.id);
        setPromoMsg(`Promoción "${p.nombre}" desactivada.`);
      } else {
        await activatePromotion(p.id);
        setPromoMsg(`Promoción "${p.nombre}" activada.`);
      }
      await loadPromos();
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : "No se pudo cambiar el estado de la promoción.");
    }
  }

  async function submitCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCodeError("");
    setCodeMsg("");
    const promocionId = Number(codeForm.promocion_id);
    if (!Number.isInteger(promocionId) || promocionId <= 0 || !codeForm.codigo.trim() || !codeForm.fecha_inicio || !codeForm.fecha_fin) {
      setCodeError("Completa promoción, código, fecha inicio y fecha fin.");
      return;
    }
    const payload: PromoCodePayload = {
      promocion_id: promocionId,
      codigo: codeForm.codigo.trim(),
      fecha_inicio: toApiDateTime(codeForm.fecha_inicio),
      fecha_fin: toApiDateTime(codeForm.fecha_fin),
      activo: codeForm.activo,
    };
    if (codeForm.limite_usos.trim()) {
      const n = Number(codeForm.limite_usos);
      if (Number.isInteger(n) && n > 0) payload.limite_usos = n;
    }
    setSavingCode(true);
    try {
      await createPromoCode(payload);
      setCodeMsg("Código promocional creado correctamente.");
      setCodeForm(emptyCodeForm);
      await loadCodes();
    } catch (err) {
      setCodeError(err instanceof Error ? err.message : "No se pudo crear el código promocional.");
    } finally {
      setSavingCode(false);
    }
  }

  async function toggleCode(code: PromoCodeRecord) {
    setCodeError("");
    setCodeMsg("");
    try {
      if (code.activo) {
        await deactivatePromoCode(code.id);
        setCodeMsg(`Código "${code.codigo}" desactivado.`);
      } else {
        await activatePromoCode(code.id);
        setCodeMsg(`Código "${code.codigo}" activado.`);
      }
      await loadCodes();
    } catch (err) {
      setCodeError(err instanceof Error ? err.message : "No se pudo cambiar el estado del código.");
    }
  }

  async function loadPoints(clienteIdStr: string) {
    setSelectedCustomerId(clienteIdStr);
    setPointsBalance(null);
    setPointsHistory([]);
    setPointsError("");
    const clienteId = Number(clienteIdStr);
    if (!Number.isInteger(clienteId) || clienteId <= 0) return;
    setLoadingPoints(true);
    try {
      const [balance, history] = await Promise.all([
        fetchCustomerPoints(clienteId),
        fetchCustomerPointsHistory(clienteId),
      ]);
      setPointsBalance(balance);
      setPointsHistory(Array.isArray(history) ? history : []);
    } catch (err) {
      setPointsError(err instanceof Error ? err.message : "No se pudieron cargar los puntos del cliente.");
    } finally {
      setLoadingPoints(false);
    }
  }

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Marketing y fidelización</p>
          <h1>Promociones y fidelización</h1>
          <p>Administra promociones, códigos promocionales y consulta movimientos de puntos de clientes (datos reales).</p>
        </div>
        <div className="admin-action-group">
          <button className="button-secondary" type="button" onClick={() => { void loadPromos(); void loadCodes(); }} disabled={loadingPromos || loadingCodes}>
            {(loadingPromos || loadingCodes) ? "Actualizando..." : "Actualizar"}
          </button>
        </div>
      </div>

      {/* PROMOCIONES */}
      <section className="admin-card" style={{ marginBottom: "1rem" }}>
        <div className="admin-card-heading">
          <div>
            <h2>{editingPromoId === null ? "Crear promoción" : `Editar promoción #${editingPromoId}`}</h2>
            <p>Datos reales desde <code>/promociones/admin</code>.</p>
          </div>
        </div>

        <form className="admin-form-grid" onSubmit={submitPromo}>
          <label>Nombre *<input value={promoForm.nombre} onChange={(e) => setPromoForm((p) => ({ ...p, nombre: e.target.value }))} required maxLength={120} /></label>
          <label>Tipo *
            <select value={promoForm.tipo} onChange={(e) => setPromoForm((p) => ({ ...p, tipo: e.target.value as PromotionType }))}>
              <option value="PORCENTAJE">PORCENTAJE</option>
              <option value="MONTO_FIJO">MONTO_FIJO</option>
              <option value="PRECIO_ESPECIAL">PRECIO_ESPECIAL</option>
              <option value="PUNTOS_EXTRA">PUNTOS_EXTRA</option>
            </select>
          </label>
          <label>Aplica a
            <select value={promoForm.aplica_a} onChange={(e) => setPromoForm((p) => ({ ...p, aplica_a: e.target.value as PromotionScope }))}>
              <option value="TODOS">TODOS</option>
              <option value="PRODUCTOS_ESPECIFICOS">PRODUCTOS_ESPECIFICOS</option>
            </select>
          </label>
          <label>Valor *<input value={promoForm.valor} onChange={(e) => setPromoForm((p) => ({ ...p, valor: e.target.value }))} required placeholder="Ej. 10.00" /></label>
          <label>Fecha inicio *<input type="datetime-local" value={promoForm.fecha_inicio} onChange={(e) => setPromoForm((p) => ({ ...p, fecha_inicio: e.target.value }))} required /></label>
          <label>Fecha fin *<input type="datetime-local" value={promoForm.fecha_fin} onChange={(e) => setPromoForm((p) => ({ ...p, fecha_fin: e.target.value }))} required /></label>
          <label>Compra mínima<input value={promoForm.compra_minima} onChange={(e) => setPromoForm((p) => ({ ...p, compra_minima: e.target.value }))} placeholder="0" /></label>
          <label>Uso máximo (opcional)<input value={promoForm.uso_maximo} onChange={(e) => setPromoForm((p) => ({ ...p, uso_maximo: e.target.value }))} placeholder="Vacío = sin límite" /></label>
          <label style={{ gridColumn: "1 / -1" }}>Descripción<textarea value={promoForm.descripcion} onChange={(e) => setPromoForm((p) => ({ ...p, descripcion: e.target.value }))} maxLength={500} rows={2} /></label>
          <label className="admin-checkbox-field"><input type="checkbox" checked={promoForm.aplica_esenciales} onChange={(e) => setPromoForm((p) => ({ ...p, aplica_esenciales: e.target.checked }))} />Aplica a esenciales</label>
          <label className="admin-checkbox-field"><input type="checkbox" checked={promoForm.activo} onChange={(e) => setPromoForm((p) => ({ ...p, activo: e.target.checked }))} />Activa</label>
          <div className="admin-action-group" style={{ alignItems: "end" }}>
            <button className="button-primary" type="submit" disabled={savingPromo}>{savingPromo ? "Guardando..." : editingPromoId === null ? "Crear promoción" : "Guardar cambios"}</button>
            {editingPromoId !== null && <button className="button-secondary" type="button" onClick={cancelEditPromo} disabled={savingPromo}>Cancelar edición</button>}
          </div>
        </form>

        {promoMsg && <p className="form-status" role="status">{promoMsg}</p>}
        {promoError && <p className="form-status" role="alert">{promoError}</p>}

        <div className="admin-table-wrap" style={{ marginTop: "1rem" }}>
          <table className="admin-table">
            <thead><tr><th>ID</th><th>Nombre</th><th>Tipo</th><th>Valor</th><th>Vigencia</th><th>Estado</th><th>Usos</th><th>Acciones</th></tr></thead>
            <tbody>
              {loadingPromos && <tr><td colSpan={8}>Cargando promociones...</td></tr>}
              {!loadingPromos && !promoError && promos.length === 0 && <tr><td colSpan={8}>No hay promociones registradas.</td></tr>}
              {!loadingPromos && !promoError && promos.map((p) => {
                const st = estadoPromocion(p);
                return (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.nombre}<div style={{ fontSize: "0.82rem", color: "#666" }}>{p.descripcion || "-"}</div></td>
                    <td>{p.tipo}</td>
                    <td>{p.valor}</td>
                    <td>{formatDate(p.fecha_inicio)}<br />{formatDate(p.fecha_fin)}</td>
                    <td><span className="status-pill" style={badgeStyle(st.tone)}>{st.label}</span></td>
                    <td>{p.usos_actuales}{p.uso_maximo !== null ? ` / ${p.uso_maximo}` : " / ∞"}</td>
                    <td>
                      <div className="admin-action-group">
                        <button className="button-secondary" type="button" onClick={() => startEditPromo(p)}>Editar</button>
                        <button className="button-secondary" type="button" onClick={() => void togglePromo(p)}>{p.activo ? "Desactivar" : "Activar"}</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* CODIGOS */}
      <section className="admin-card" style={{ marginBottom: "1rem" }}>
        <div className="admin-card-heading">
          <div>
            <h2>Códigos promocionales</h2>
            <p>Datos reales desde <code>/codigos-promocionales</code>.</p>
          </div>
        </div>

        <form className="admin-form-grid" onSubmit={submitCode}>
          <label>Promoción *
            <select value={codeForm.promocion_id} onChange={(e) => setCodeForm((p) => ({ ...p, promocion_id: e.target.value }))} required>
              <option value="">Selecciona una promoción</option>
              {promos.map((p) => <option key={p.id} value={p.id}>#{p.id} - {p.nombre}</option>)}
            </select>
          </label>
          <label>Código *<input value={codeForm.codigo} onChange={(e) => setCodeForm((p) => ({ ...p, codigo: e.target.value }))} required maxLength={50} /></label>
          <label>Límite usos (opcional)<input value={codeForm.limite_usos} onChange={(e) => setCodeForm((p) => ({ ...p, limite_usos: e.target.value }))} /></label>
          <label>Fecha inicio *<input type="datetime-local" value={codeForm.fecha_inicio} onChange={(e) => setCodeForm((p) => ({ ...p, fecha_inicio: e.target.value }))} required /></label>
          <label>Fecha fin *<input type="datetime-local" value={codeForm.fecha_fin} onChange={(e) => setCodeForm((p) => ({ ...p, fecha_fin: e.target.value }))} required /></label>
          <label className="admin-checkbox-field"><input type="checkbox" checked={codeForm.activo} onChange={(e) => setCodeForm((p) => ({ ...p, activo: e.target.checked }))} />Activo</label>
          <div className="admin-action-group" style={{ alignItems: "end" }}>
            <button className="button-primary" type="submit" disabled={savingCode}>{savingCode ? "Guardando..." : "Crear código"}</button>
          </div>
        </form>

        {codeMsg && <p className="form-status" role="status">{codeMsg}</p>}
        {codeError && <p className="form-status" role="alert">{codeError}</p>}

        <div className="admin-table-wrap" style={{ marginTop: "1rem" }}>
          <table className="admin-table">
            <thead><tr><th>ID</th><th>Código</th><th>Promoción</th><th>Vigencia</th><th>Usos</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>
              {loadingCodes && <tr><td colSpan={7}>Cargando códigos...</td></tr>}
              {!loadingCodes && !codeError && codes.length === 0 && <tr><td colSpan={7}>No hay códigos promocionales registrados.</td></tr>}
              {!loadingCodes && !codeError && codes.map((c) => {
                const promo = promoById.get(c.promocion_id);
                return (
                  <tr key={c.id}>
                    <td>{c.id}</td>
                    <td><strong>{c.codigo}</strong></td>
                    <td>#{c.promocion_id}{promo ? ` - ${promo.nombre}` : ""}</td>
                    <td>{formatDate(c.fecha_inicio)}<br />{formatDate(c.fecha_fin)}</td>
                    <td>{c.usos_actuales}{c.limite_usos !== null ? ` / ${c.limite_usos}` : " / ∞"}</td>
                    <td><span className="status-pill" style={badgeStyle(c.activo ? "ok" : "off")}>{c.activo ? "Activo" : "Inactivo"}</span></td>
                    <td>
                      <button className="button-secondary" type="button" onClick={() => void toggleCode(c)}>{c.activo ? "Desactivar" : "Activar"}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* PUNTOS */}
      <section className="admin-card">
        <div className="admin-card-heading">
          <div>
            <h2>Puntos de clientes</h2>
            <p>Consulta real de saldo e historial (<code>/customers</code>, <code>/puntos/:clienteId</code>, <code>/puntos/:clienteId/historial</code>).</p>
          </div>
        </div>

        <div className="admin-form-grid" style={{ marginBottom: "1rem" }}>
          <label>Cliente
            <select value={selectedCustomerId} onChange={(e) => void loadPoints(e.target.value)} disabled={loadingCustomers}>
              <option value="">{loadingCustomers ? "Cargando clientes..." : "Selecciona un cliente"}</option>
              {customers.map((c) => <option key={c.id} value={c.id}>#{c.id} - {c.nombre_completo} (CI: {c.ci})</option>)}
            </select>
          </label>
        </div>

        {pointsError && <p className="form-status" role="alert">{pointsError}</p>}
        {loadingPoints && <p className="form-status" role="status">Cargando puntos...</p>}

        {pointsBalance && !loadingPoints && (
          <div className="admin-stat-grid" style={{ marginBottom: "1rem" }}>
            <article className="admin-stat-card"><span>Puntos disponibles</span><strong>{pointsBalance.puntos_disponibles}</strong></article>
            <article className="admin-stat-card"><span>Puntos acumulados</span><strong>{pointsBalance.puntos_acumulados}</strong></article>
          </div>
        )}

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>ID</th><th>Fecha</th><th>Tipo</th><th>Puntos</th><th>Venta</th><th>Descripción</th></tr></thead>
            <tbody>
              {!selectedCustomerId && <tr><td colSpan={6}>Selecciona un cliente para ver su historial de puntos.</td></tr>}
              {selectedCustomerId && loadingPoints && <tr><td colSpan={6}>Cargando historial...</td></tr>}
              {selectedCustomerId && !loadingPoints && !pointsError && pointsHistory.length === 0 && <tr><td colSpan={6}>Este cliente no tiene movimientos de puntos.</td></tr>}
              {selectedCustomerId && !loadingPoints && !pointsError && pointsHistory.map((t) => (
                <tr key={t.id}>
                  <td>{t.id}</td>
                  <td>{formatDate(t.fecha_movimiento)}</td>
                  <td>{t.tipo}</td>
                  <td style={{ color: t.puntos < 0 ? "#9b1c2f" : "#267345", fontWeight: 600 }}>{t.puntos > 0 ? `+${t.puntos}` : t.puntos}</td>
                  <td>{t.venta_id ?? "-"}</td>
                  <td>{t.descripcion || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
