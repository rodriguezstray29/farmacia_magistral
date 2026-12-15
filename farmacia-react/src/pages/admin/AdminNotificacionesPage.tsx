import { useCallback, useEffect, useState } from "react";
import { fetchNotifications, markNotificationRead, type NotificationRecord } from "../../api/notifications";
import { buildWhatsAppUrl, WHATSAPP_DEFAULT_MESSAGE } from "../../config/whatsapp";

function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("es-BO", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function estadoStyle(estado: string) {
  switch (estado) {
    case "LEIDA":
      return { background: "#e8f5ed", color: "#267345", border: "1px solid #cfe8d8" };
    case "ENVIADA":
      return { background: "#e7f1ff", color: "#1f5fbf", border: "1px solid #cfe0fb" };
    case "FALLIDA":
      return { background: "#fbe9eb", color: "#9b1c2f", border: "1px solid #f2ccd2" };
    default:
      return { background: "#fff3e0", color: "#9a5b00", border: "1px solid #f3ddb8" };
  }
}

export function AdminNotificacionesPage() {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [whatsAppMessage, setWhatsAppMessage] = useState(WHATSAPP_DEFAULT_MESSAGE);

  const whatsappUrl = buildWhatsAppUrl(whatsAppMessage);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchNotifications();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar las notificaciones.");
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function handleMarkRead(notification: NotificationRecord) {
    if (notification.estado === "LEIDA") return;
    setBusyId(notification.id);
    setError("");
    setMessage("");
    try {
      await markNotificationRead(notification.id);
      setMessage(`Notificación #${notification.id} marcada como leída.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo marcar la notificación como leída.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Comunicación</p>
          <h1>Notificaciones y WhatsApp</h1>
          <p>Consulta notificaciones reales del sistema y abre WhatsApp con un mensaje preparado.</p>
        </div>
        <div className="admin-action-group">
          <button className="button-secondary" type="button" onClick={() => void load()} disabled={loading}>
            {loading ? "Actualizando..." : "Actualizar"}
          </button>
        </div>
      </div>

      {error && <p className="form-status" role="alert">{error}</p>}
      {message && <p className="form-status" role="status">{message}</p>}

      <section className="admin-card" style={{ marginBottom: "1rem" }}>
        <div className="admin-card-heading">
          <div>
            <h2>WhatsApp</h2>
            <p>Acción de frontend: abre WhatsApp con un mensaje preparado (sin envío automático ni almacenamiento).</p>
          </div>
        </div>

        <div className="admin-form-grid">
          <label style={{ gridColumn: "1 / -1" }}>
            Mensaje preparado
            <textarea
              value={whatsAppMessage}
              onChange={(e) => setWhatsAppMessage(e.target.value)}
              rows={3}
              maxLength={500}
            />
          </label>
          <div className="admin-action-group" style={{ alignItems: "end" }}>
            <a
              className="button-primary"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir WhatsApp
            </a>
          </div>
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-heading admin-table-heading">
          <div>
            <h2>Notificaciones del sistema</h2>
            <p>Datos reales desde <code>GET /notificaciones</code>.</p>
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Título</th>
                <th>Mensaje</th>
                <th>Canal</th>
                <th>Estado</th>
                <th>Fecha creación</th>
                <th>Fecha envío/lectura</th>
                <th>Destino</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={9}>Cargando notificaciones...</td></tr>
              )}
              {!loading && !error && notifications.length === 0 && (
                <tr><td colSpan={9}>No hay notificaciones para mostrar.</td></tr>
              )}
              {!loading && !error && notifications.map((n) => (
                <tr key={n.id}>
                  <td>{n.id}</td>
                  <td>{n.titulo}</td>
                  <td style={{ whiteSpace: "normal", minWidth: "220px" }}>{n.mensaje}</td>
                  <td>{n.canal || "-"}</td>
                  <td>
                    <span className="status-pill" style={estadoStyle(String(n.estado))}>
                      {n.estado || "-"}
                    </span>
                  </td>
                  <td>{formatDate(n.fecha_creacion)}</td>
                  <td>{formatDate(n.fecha_envio)}</td>
                  <td>{n.cliente_id ? `Cliente #${n.cliente_id}` : n.usuario_id ? `Usuario #${n.usuario_id}` : "-"}</td>
                  <td>
                    <button
                      className="button-secondary"
                      type="button"
                      disabled={busyId === n.id || n.estado === "LEIDA"}
                      onClick={() => void handleMarkRead(n)}
                    >
                      {n.estado === "LEIDA" ? "Leída" : busyId === n.id ? "Guardando..." : "Marcar leída"}
                    </button>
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
