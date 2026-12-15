import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDemoAuth } from "../../components/useDemoAuth";
import { buildWhatsAppUrl } from "../../config/whatsapp";
import { fetchMyOrderDetailByCode, type OrderFullDetail } from "../../api/orders";
import { fetchReceiptsBySale, fetchSalesByCustomer, type Receipt, type Sale } from "../../api/sales";
import { apiRequestBlob } from "../../api/client";

function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("es-BO");
}

function money(value: string | number | null | undefined) {
  const n = Number(value ?? 0);
  return `Bs ${n.toFixed(2)}`;
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

const STATUS_STEPS = ["PENDIENTE", "CONFIRMADO", "EN_PREPARACION", "LISTO_PARA_RETIRO", "EN_CAMINO", "ENTREGADO"] as const;

// Muestra el detalle real del pedido del cliente autenticado.
export function PedidoDetallePage() {
  const { codigo } = useParams();
  const { clientUser } = useDemoAuth();
  const clientIsAuthenticated = !!clientUser;
  const [order, setOrder] = useState<OrderFullDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [relatedSale, setRelatedSale] = useState<Sale | null>(null);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [receiptMsg, setReceiptMsg] = useState("");

  useEffect(() => {
    if (!clientIsAuthenticated || !codigo) {
      setOrder(null);
      setRelatedSale(null);
      setReceipts([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    setReceiptMsg("");
    fetchMyOrderDetailByCode(codigo)
      .then(async (data) => {
        if (!active) return;
        setOrder(data);
        setRelatedSale(null);
        setReceipts([]);
        if (clientUser?.sub) {
          try {
            const sales = await fetchSalesByCustomer(Number(clientUser.sub));
            if (!active) return;
            const sale = (Array.isArray(sales) ? sales : []).find((sv) => Number(sv.pedido_id) === Number(data.id)) ?? null;
            setRelatedSale(sale);
            if (sale) {
              const recs = await fetchReceiptsBySale(sale.id);
              if (!active) return;
              setReceipts(Array.isArray(recs) ? recs : []);
            }
          } catch {
            // No bloquear detalle del pedido si comprobante/venta no está disponible.
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "No se pudo cargar el pedido.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [clientIsAuthenticated, codigo, clientUser?.sub]);

  async function downloadReceiptPdf(receiptId: number) {
    setReceiptMsg("");
    try {
      const blob = await apiRequestBlob(`/comprobantes/${receiptId}/pdf`, { auth: true });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `comprobante-${receiptId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setReceiptMsg(err instanceof Error ? err.message : 'No se pudo descargar el comprobante.');
    }
  }

  const reachedStatuses = useMemo(() => {
    const set = new Set<string>();
    if (order?.estado) set.add(order.estado);
    (order?.historial_estados ?? []).forEach((h) => {
      if (h.estado_nuevo) set.add(h.estado_nuevo);
    });
    return set;
  }, [order]);

  return (
    <main className="container standard-page">
      <Link to="/pedidos" className="text-link">← Mis pedidos</Link>
      <section className="surface-card order-detail">
        <p className="eyebrow">Seguimiento</p>
        <h1>Pedido {codigo}</h1>

        {!clientIsAuthenticated ? (
          <p>Inicia sesión como cliente para ver el detalle de tu pedido.</p>
        ) : loading ? (
          <p>Cargando pedido...</p>
        ) : error ? (
          <p className="form-status error">{error}</p>
        ) : !order ? (
          <p>No se encontró el pedido.</p>
        ) : (
          <>
            <div className="admin-form-grid" style={{ marginTop: "1rem" }}>
              <p><strong>Código:</strong> {order.codigo_pedido}</p>
              <p><strong>Estado:</strong> {formatStatus(order.estado)}</p>
              <p><strong>Fecha:</strong> {formatDate(order.fecha_pedido)}</p>
              <p><strong>Tipo entrega:</strong> {order.tipo_entrega === "DELIVERY" ? "Delivery" : "Retiro en sucursal"}</p>
              <p><strong>Momento pago:</strong> {String(order.momento_pago).replaceAll("_", " ")}</p>
              <p><strong>Total:</strong> {money(order.total)}</p>
              <p><strong>Subtotal:</strong> {money(order.subtotal)}</p>
              <p><strong>Delivery:</strong> {money(order.costo_delivery)}</p>
            </div>

            {order.tipo_entrega === "DELIVERY" && (
              <div style={{ marginTop: "1rem" }}>
                <h2>Datos de entrega</h2>
                <p><strong>Nombre:</strong> {order.entrega_nombre || "-"}</p>
                <p><strong>Teléfono:</strong> {order.entrega_telefono || "-"}</p>
                <p><strong>Dirección:</strong> {order.entrega_direccion || "-"}</p>
                <p><strong>Referencia:</strong> {order.entrega_referencia || "-"}</p>
                <p style={{ marginTop: "0.75rem" }}>
                  <a
                    className="button-primary"
                    href={buildWhatsAppUrl([
                      "Hola Farmacia Magistral, quiero coordinar mi delivery.",
                      `Pedido: ${order.codigo_pedido}`,
                      `Cliente: ${(order.entrega_nombre || order.cliente?.nombre_completo || "Cliente")}`,
                      "Productos:",
                      ...(order.detalles ?? []).map((d) => `- ${d.producto?.nombre ?? ("Producto #" + d.producto_id)} x${d.cantidad}`),
                      `Total productos: Bs ${Number(order.total ?? 0).toFixed(2)}`,
                      `Dirección de entrega: ${order.entrega_direccion || "-"}`,
                      order.entrega_referencia ? `Referencia: ${order.entrega_referencia}` : null,
                      "Quedo atento para coordinar el delivery y el costo por WhatsApp.",
                    ].filter(Boolean).join("\n"))}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Coordinar por WhatsApp
                  </a>
                </p>
                <p className="form-status" style={{ marginTop: "0.5rem" }}>El costo de delivery se acuerda por WhatsApp.</p>
              </div>
            )}

            <div style={{ marginTop: "1rem" }}>
              <h2>Estado del pedido</h2>
              {(order.estado === "CANCELADO" || order.estado === "VENCIDO") && (
                <p className="form-status error">Este pedido se encuentra en estado {formatStatus(order.estado)}.</p>
              )}
              <ol className="order-timeline">
                {STATUS_STEPS.map((step) => (
                  <li key={step} className={reachedStatuses.has(step) ? "complete" : ""}>
                    {formatStatus(step)}
                  </li>
                ))}
              </ol>
            </div>

            <div style={{ marginTop: "1rem" }}>
              <h2>Productos</h2>
              {(order.detalles ?? []).length === 0 ? (
                <p>No hay productos registrados para este pedido.</p>
              ) : (
                <div className="account-orders">
                  {order.detalles.map((d) => (
                    <div className="cart-line" key={d.id}>
                      <div>
                        <h3>{d.producto ? `${d.producto.nombre}${d.producto.presentacion ? ` (${d.producto.presentacion})` : ""}` : `Producto #${d.producto_id}`}</h3>
                        <p>Cantidad: {d.cantidad}</p>
                      </div>
                      <div>
                        <p><strong>{money(d.subtotal)}</strong></p>
                        <p>Precio unit.: {money(d.precio_unitario)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ marginTop: "1rem" }}>
              <h2>Historial</h2>
              {(order.historial_estados ?? []).length === 0 ? (
                <p>No hay historial registrado.</p>
              ) : (
                <ul className="readiness-list">
                  {order.historial_estados.map((h) => (
                    <li key={h.id}>
                      <span className="readiness-dot demo" />
                      <span>
                        <strong>{formatDate(h.fecha_cambio)}</strong> — {h.estado_anterior ? `${formatStatus(h.estado_anterior)} → ` : ""}
                        {formatStatus(h.estado_nuevo)}
                        {h.comentario ? ` (${h.comentario})` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div style={{ marginTop: "1rem" }}>
              <h2>Pagos</h2>
              {(order.pagos ?? []).length === 0 ? (
                <p>No hay pagos registrados para este pedido.</p>
              ) : (
                <div className="account-orders">
                  {order.pagos.map((p) => (
                    <div className="cart-line" key={p.id}>
                      <div>
                        <h3>{p.metodo}</h3>
                        <p>{p.fecha_pago ? formatDate(p.fecha_pago) : formatDate(p.fecha_creacion)}</p>
                        {p.referencia_externa ? <p>Ref: {p.referencia_externa}</p> : null}
                      </div>
                      <div>
                        <span className="status-pill">{formatStatus(p.estado)}</span>
                        <p><strong>{money(p.monto)}</strong></p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ marginTop: "1rem" }}>
              <h2>Comprobante</h2>
              <p className="form-status" style={{ marginTop: 0 }}>Comprobante interno del sistema (no factura fiscal).</p>
              {receiptMsg && <p className="form-status error">{receiptMsg}</p>}
              {!relatedSale ? (
                <p>No hay venta/comprobante disponible para este pedido todavía.</p>
              ) : receipts.length === 0 ? (
                <p>La venta #{relatedSale.id} está registrada, pero aún no hay comprobante emitido.</p>
              ) : (
                <div className="account-orders">
                  {receipts.map((r) => (
                    <div className="cart-line" key={r.id}>
                      <div>
                        <h3>{r.numero_comprobante}</h3>
                        <p>Fecha: {formatDate(r.fecha_emision)}</p>
                        <p>Estado: {r.estado} · Tipo: {r.tipo}</p>
                      </div>
                      <div>
                        <p><strong>{money(r.total)}</strong></p>
                        <button className="button-secondary" type="button" onClick={() => void downloadReceiptPdf(r.id)}>
                          Descargar PDF
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {order.observaciones ? (
              <div style={{ marginTop: "1rem" }}>
                <h2>Observaciones</h2>
                <p>{order.observaciones}</p>
              </div>
            ) : null}
          </>
        )}
      </section>
    </main>
  );
}
