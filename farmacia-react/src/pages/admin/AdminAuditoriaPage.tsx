import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchAuditLogs, type AuditLogRecord } from "../../api/audit";

function formatFecha(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "-";
  return date.toLocaleString("es-BO", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatActor(record: AuditLogRecord): string {
  if (record.usuario_id !== null && record.usuario_id !== undefined) {
    return `Usuario #${record.usuario_id}`;
  }
  if (record.cliente_id !== null && record.cliente_id !== undefined) {
    return `Cliente #${record.cliente_id}`;
  }
  return "-";
}

function actionTone(action: string): "ingreso" | "salida" | "neutral" {
  const normalized = action.trim().toUpperCase();
  if (normalized === "INGRESO") return "ingreso";
  if (normalized === "SALIDA") return "salida";
  return "neutral";
}

export function AdminAuditoriaPage() {
  const [registros, setRegistros] = useState<AuditLogRecord[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const data = await fetchAuditLogs();
      setRegistros(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los registros de auditoría.");
      setRegistros([]);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const resumen = useMemo(() => {
    const ingresos = registros.filter((r) => actionTone(r.accion) === "ingreso").length;
    const salidas = registros.filter((r) => actionTone(r.accion) === "salida").length;
    return { total: registros.length, ingresos, salidas };
  }, [registros]);

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Seguridad y control</p>
          <h1>Registro de accesos / auditoría</h1>
          <p>Consulta los últimos eventos registrados por el sistema (incluye ingresos y salidas de sesión).</p>
        </div>
        <div className="admin-action-group">
          <button className="button-secondary" type="button" onClick={() => void cargar()} disabled={cargando}>
            {cargando ? "Actualizando..." : "Actualizar"}
          </button>
        </div>
      </div>

      <section className="admin-stat-grid" aria-label="Resumen de auditoría">
        <article className="admin-stat-card">
          <span>Total registros</span>
          <strong>{resumen.total}</strong>
          <small>Últimos registros disponibles</small>
        </article>
        <article className="admin-stat-card">
          <span>Ingresos</span>
          <strong>{resumen.ingresos}</strong>
          <small>Eventos INGRESO</small>
        </article>
        <article className="admin-stat-card">
          <span>Salidas</span>
          <strong>{resumen.salidas}</strong>
          <small>Eventos SALIDA</small>
        </article>
      </section>

      <section className="admin-card">
        <div className="admin-card-heading admin-table-heading">
          <div>
            <h2>Eventos registrados</h2>
            <p>Fuente: endpoint <code>GET /auditoria</code> (datos reales del backend).</p>
          </div>
        </div>

        {error && <p className="form-status" role="alert">{error}</p>}

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Usuario / Cliente</th>
                <th>Acción</th>
                <th>Módulo</th>
                <th>IP</th>
                <th>Navegador / Agente</th>
                <th>Descripción</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr>
                  <td colSpan={7}>Cargando registros de auditoría...</td>
                </tr>
              )}

              {!cargando && !error && registros.length === 0 && (
                <tr>
                  <td colSpan={7}>No hay registros de auditoría para mostrar.</td>
                </tr>
              )}

              {!cargando && registros.map((record) => {
                const tone = actionTone(record.accion);
                const badgeStyle =
                  tone === "ingreso"
                    ? { background: "#e8f5ed", color: "#267345", border: "1px solid #cfe8d8" }
                    : tone === "salida"
                    ? { background: "#fff3e0", color: "#9a5b00", border: "1px solid #f3ddb8" }
                    : { background: "#f4f5f5", color: "#555", border: "1px solid #e5e5e5" };

                return (
                  <tr key={String(record.id)}>
                    <td>{formatFecha(record.fecha_evento)}</td>
                    <td>{formatActor(record)}</td>
                    <td>
                      <span
                        className="status-pill"
                        style={badgeStyle}
                        aria-label={`Acción ${record.accion}`}
                      >
                        {record.accion || "-"}
                      </span>
                    </td>
                    <td>{record.modulo || "-"}</td>
                    <td>{record.direccion_ip || "-"}</td>
                    <td style={{ maxWidth: "320px", whiteSpace: "normal", wordBreak: "break-word" }}>
                      {record.agente_usuario || "-"}
                    </td>
                    <td>{record.descripcion || "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
