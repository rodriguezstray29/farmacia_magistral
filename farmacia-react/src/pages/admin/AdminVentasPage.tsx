import { useCallback, useEffect, useMemo, useState } from "react";
import AdminTable from "../../components/AdminTable";
import { fetchProducts } from "../../api/catalog";
import { fetchBranches, type Branch } from "../../api/inventory";
import { fetchOrderById, type Order } from "../../api/orders";
import {
  createReceipt,
  createSaleFromOrder,
  fetchPaymentsBySale,
  fetchReceiptsBySale,
  fetchSaleDetails,
  fetchSaleById,
  fetchSales,
  type Payment,
  type Receipt,
  type Sale,
  type SaleDetail,
} from "../../api/sales";
import type { Producto } from "../../types/types";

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

export function AdminVentasPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [q, setQ] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState("");
  const [origenFiltro, setOrigenFiltro] = useState("");

  const [selectedSaleId, setSelectedSaleId] = useState<number | null>(null);
  const [detail, setDetail] = useState<Sale | null>(null);
  const [details, setDetails] = useState<SaleDetail[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [relatedOrder, setRelatedOrder] = useState<Order | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [loadingOrder, setLoadingOrder] = useState(false);

  const [pedidoParaVenta, setPedidoParaVenta] = useState("");
  const [creatingSale, setCreatingSale] = useState(false);
  const [creatingReceipt, setCreatingReceipt] = useState(false);

  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.nombre])), [branches]);
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const loadBase = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [salesData, branchesData, productsData] = await Promise.all([
        fetchSales(),
        fetchBranches(),
        fetchProducts({ includeInactive: true }).catch(() => []),
      ]);
      setSales(Array.isArray(salesData) ? salesData : []);
      setBranches(Array.isArray(branchesData) ? branchesData : []);
      setProducts(Array.isArray(productsData) ? productsData : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar las ventas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadBase(); }, [loadBase]);

  const filteredSales = useMemo(() => {
    const text = q.trim().toLowerCase();
    return sales.filter((s) => {
      if (estadoFiltro && s.estado !== estadoFiltro) return false;
      if (origenFiltro && s.origen !== origenFiltro) return false;
      if (text) {
        const hay = `${s.id} ${s.cliente_id} ${s.pedido_id ?? ""} ${s.estado} ${s.origen}`.toLowerCase();
        if (!hay.includes(text)) return false;
      }
      return true;
    });
  }, [sales, q, estadoFiltro, origenFiltro]);

  async function openDetail(saleId: number) {
    setSelectedSaleId(saleId);
    setLoadingDetail(true);
    setDetailError("");
    setMessage("");
    setRelatedOrder(null);
    try {
      const [saleData, detailData, paymentData, receiptData] = await Promise.all([
        fetchSaleById(saleId),
        fetchSaleDetails(saleId),
        fetchPaymentsBySale(saleId),
        fetchReceiptsBySale(saleId),
      ]);
      setDetail(saleData);
      setDetails(Array.isArray(detailData) ? detailData : []);
      setPayments(Array.isArray(paymentData) ? paymentData : []);
      setReceipts(Array.isArray(receiptData) ? receiptData : []);

      if (saleData.pedido_id) {
        setLoadingOrder(true);
        try {
          const orderData = await fetchOrderById(saleData.pedido_id);
          setRelatedOrder(orderData);
        } catch {
          setRelatedOrder(null);
        } finally {
          setLoadingOrder(false);
        }
      }
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "No se pudo cargar el detalle de la venta.");
      setDetail(null);
      setDetails([]);
      setPayments([]);
      setReceipts([]);
      setRelatedOrder(null);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function refreshSelectedSale(saleId: number) {
    await openDetail(saleId);
  }

  async function handleCreateSaleFromOrder() {
    const pedidoId = Number(pedidoParaVenta);
    if (!Number.isInteger(pedidoId) || pedidoId < 1) {
      setError("Ingresa un ID de pedido válido para crear la venta.");
      return;
    }
    const ok = window.confirm(
      `Confirmar creación de venta desde pedido #${pedidoId}.\n\nEsta operación tiene efectos en backend (puede consumir reservas, generar movimientos de stock/salida y acreditar puntos). No uses esto como prueba si no deseas modificar datos.`
    );
    if (!ok) return;

    setCreatingSale(true);
    setError("");
    setMessage("");
    try {
      const sale = await createSaleFromOrder(pedidoId);
      setMessage(`Venta #${sale.id} creada desde pedido #${pedidoId}.`);
      setPedidoParaVenta("");
      await loadBase();
      await openDetail(sale.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la venta desde el pedido.");
    } finally {
      setCreatingSale(false);
    }
  }

  async function handleCreateReceipt() {
    if (!detail) return;
    const ok = window.confirm(
      `Confirmar emisión de comprobante para la venta #${detail.id}.\n\nEsta operación crea un comprobante en backend (si la venta está completada y no existe uno previo).`
    );
    if (!ok) return;
    setCreatingReceipt(true);
    setError("");
    setMessage("");
    try {
      await createReceipt(detail.id);
      setMessage(`Comprobante emitido para la venta #${detail.id}.`);
      await refreshSelectedSale(detail.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo emitir el comprobante.");
    } finally {
      setCreatingReceipt(false);
    }
  }

  const paymentSummary = useMemo(() => {
    if (payments.length === 0) return "Sin pagos registrados.";
    const states = Array.from(new Set(payments.map((p) => p.estado)));
    return `Pagos: ${payments.length}. Estados presentes: ${states.join(", ")}. (No se calcula estado consolidado; se muestran estados reales por pago).`;
  }, [payments]);

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Ventas y comprobantes</h1>
          <p>Consulta ventas reales, sus detalles, pagos y comprobantes. La creación de venta/comprobante es una operación con efectos.</p>
        </div>
        <div className="admin-action-group">
          <button className="button-secondary" type="button" onClick={() => void loadBase()} disabled={loading}>
            {loading ? "Cargando..." : "Actualizar"}
          </button>
        </div>
      </div>

      {message && <p className="form-status" role="status">{message}</p>}
      {error && <p className="form-status" role="alert">{error}</p>}

      <section className="admin-card" style={{ marginBottom: "1rem" }}>
        <div className="admin-card-heading">
          <div>
            <h2>Crear venta desde pedido (operación con efectos)</h2>
            <p>Usa <code>POST /ventas/desde-pedido/:pedidoId</code>. Puede consumir reservas, generar movimientos de stock y acreditar puntos.</p>
          </div>
        </div>
        <div className="admin-form-grid">
          <label>
            Pedido ID
            <input value={pedidoParaVenta} onChange={(e) => setPedidoParaVenta(e.target.value)} placeholder="Ej: 15" inputMode="numeric" />
          </label>
          <div style={{ display: "flex", alignItems: "end" }}>
            <button className="button-primary" type="button" onClick={() => void handleCreateSaleFromOrder()} disabled={creatingSale}>
              {creatingSale ? "Creando venta..." : "Crear venta desde pedido"}
            </button>
          </div>
        </div>
      </section>

      <section className="admin-card" style={{ marginBottom: "1rem" }}>
        <div className="admin-card-heading admin-table-heading">
          <div>
            <h2>Listado de ventas</h2>
            <p>{filteredSales.length} venta(s) mostradas de {sales.length} cargadas.</p>
          </div>
        </div>

        <div className="admin-form-grid" style={{ marginBottom: "1rem" }}>
          <label>
            Buscar (ID / cliente / pedido / estado / origen)
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej: 12, cliente 5, PEDIDO_WEB" />
          </label>
          <label>
            Estado
            <select value={estadoFiltro} onChange={(e) => setEstadoFiltro(e.target.value)}>
              <option value="">Todos</option>
              <option value="COMPLETADA">COMPLETADA</option>
              <option value="ANULADA">ANULADA</option>
              <option value="DEVUELTA">DEVUELTA</option>
            </select>
          </label>
          <label>
            Origen
            <select value={origenFiltro} onChange={(e) => setOrigenFiltro(e.target.value)}>
              <option value="">Todos</option>
              <option value="MOSTRADOR">MOSTRADOR</option>
              <option value="PEDIDO_WEB">PEDIDO_WEB</option>
              <option value="OTRO">OTRO</option>
            </select>
          </label>
        </div>

        {loading ? <p>Cargando ventas...</p> : (
          <AdminTable
            rows={filteredSales}
            columns={[
              { label: "ID", render: (s: Sale) => s.id },
              { label: "Fecha", render: (s: Sale) => formatDate(s.fecha_venta) },
              { label: "Cliente ID", render: (s: Sale) => s.cliente_id },
              { label: "Pedido ID", render: (s: Sale) => s.pedido_id ?? "-" },
              { label: "Sucursal", render: (s: Sale) => branchMap.get(s.sucursal_id) ?? `#${s.sucursal_id}` },
              { label: "Origen", render: (s: Sale) => s.origen },
              { label: "Estado", render: (s: Sale) => s.estado },
              { label: "Total", render: (s: Sale) => money(s.total) },
              { label: "Acción", render: (s: Sale) => (
                <button className="admin-toggle-button" type="button" onClick={() => void openDetail(s.id)} disabled={loadingDetail && selectedSaleId === s.id}>
                  {loadingDetail && selectedSaleId === s.id ? "Cargando..." : "Ver detalle"}
                </button>
              )},
            ]}
            emptyMessage="No hay ventas para los filtros seleccionados."
          />
        )}
      </section>

      {detail && (
        <section className="admin-card" style={{ marginBottom: "1rem" }}>
          <div className="admin-card-heading">
            <div>
              <h2>Detalle de venta #{detail.id}</h2>
              <p>Cabecera real de la venta.</p>
            </div>
            <button className="button-secondary" type="button" onClick={() => { setDetail(null); setDetails([]); setPayments([]); setReceipts([]); setRelatedOrder(null); setSelectedSaleId(null); }}>Cerrar</button>
          </div>

          {detailError && <p className="form-status" role="alert">{detailError}</p>}
          {loadingDetail ? <p>Cargando detalle...</p> : (
            <>
              <div className="admin-form-grid">
                <p><strong>ID:</strong> {detail.id}</p>
                <p><strong>Pedido ID:</strong> {detail.pedido_id ?? "-"}</p>
                <p><strong>Cliente ID:</strong> {detail.cliente_id}</p>
                <p><strong>Sucursal:</strong> {branchMap.get(detail.sucursal_id) ?? `#${detail.sucursal_id}`} (ID {detail.sucursal_id})</p>
                <p><strong>Usuario ID:</strong> {detail.usuario_id ?? "-"}</p>
                <p><strong>Origen:</strong> {detail.origen}</p>
                <p><strong>Fecha venta:</strong> {formatDate(detail.fecha_venta)}</p>
                <p><strong>Estado:</strong> {detail.estado}</p>
                <p><strong>Subtotal:</strong> {money(detail.subtotal)}</p>
                <p><strong>Descuento:</strong> {money(detail.descuento)}</p>
                <p><strong>Total:</strong> {money(detail.total)}</p>
              </div>
              <p style={{ marginTop: "0.75rem" }}><strong>Observaciones:</strong> {detail.observaciones || "-"}</p>

              {detail.pedido_id && (
                <div style={{ marginTop: "0.75rem" }}>
                  <p><strong>Pedido relacionado:</strong> #{detail.pedido_id} {loadingOrder ? "(cargando...)" : ""}</p>
                  {relatedOrder && (
                    <p style={{ marginTop: "0.25rem" }}>
                      Código: {relatedOrder.codigo_pedido} | Estado: {relatedOrder.estado} | Entrega: {relatedOrder.tipo_entrega} | Total: {money(relatedOrder.total)} | Fecha: {formatDate(relatedOrder.fecha_pedido)}
                    </p>
                  )}
                  {!loadingOrder && !relatedOrder && (
                    <p className="form-status">No se pudo cargar la cabecera del pedido relacionado.</p>
                  )}
                </div>
              )}

              <p className="form-status" style={{ marginTop: "0.75rem" }}>
                Limitación: el detalle de venta no incluye nombres de producto/lote ni datos de cliente. Se muestra nombre/código de producto solo cuando existe en <code>GET /productos</code>.
              </p>
            </>
          )}
        </section>
      )}

      {detail && (
        <section className="admin-card" style={{ marginBottom: "1rem" }}>
          <div className="admin-card-heading">
            <div>
              <h2>Detalle de productos (venta #{detail.id})</h2>
              <p>Datos reales de <code>GET /ventas/:id/detalles</code>.</p>
            </div>
          </div>
          <AdminTable
            rows={details}
            columns={[
              { label: "Producto", render: (d: SaleDetail) => {
                const p = productMap.get(d.producto_id);
                return p ? `${p.codigo} - ${p.nombre}` : `Producto #${d.producto_id}`;
              }},
              { label: "Lote ID", render: (d: SaleDetail) => d.lote_id },
              { label: "Cantidad", render: (d: SaleDetail) => d.cantidad },
              { label: "Precio unit.", render: (d: SaleDetail) => money(d.precio_unitario) },
              { label: "Desc. unit.", render: (d: SaleDetail) => money(d.descuento_unitario) },
              { label: "Subtotal", render: (d: SaleDetail) => money(d.subtotal) },
            ]}
            emptyMessage="No hay detalles para esta venta."
          />
        </section>
      )}

      {detail && (
        <section className="admin-card" style={{ marginBottom: "1rem" }}>
          <div className="admin-card-heading">
            <div>
              <h2>Pagos asociados (venta #{detail.id})</h2>
              <p>Pagos reales desde <code>GET /pagos/venta/:ventaId</code>. No se crean/modifican pagos desde esta pantalla.</p>
            </div>
          </div>
          <p className="form-status">{paymentSummary}</p>
          <AdminTable
            rows={payments}
            columns={[
              { label: "ID", render: (p: Payment) => p.id },
              { label: "Pedido ID", render: (p: Payment) => p.pedido_id ?? "-" },
              { label: "Método", render: (p: Payment) => p.metodo },
              { label: "Monto", render: (p: Payment) => money(p.monto) },
              { label: "Estado", render: (p: Payment) => p.estado },
              { label: "Referencia", render: (p: Payment) => p.referencia_externa || "-" },
              { label: "Fecha pago", render: (p: Payment) => formatDate(p.fecha_pago) },
            ]}
            emptyMessage="No hay pagos asociados a esta venta."
          />
        </section>
      )}

      {detail && (
        <section className="admin-card">
          <div className="admin-card-heading admin-table-heading">
            <div>
              <h2>Comprobantes (venta #{detail.id})</h2>
              <p>Consulta real por venta. La emisión usa <code>POST /comprobantes/venta/:ventaId</code> (efecto en BD).</p>
            </div>
            <div className="admin-action-group">
              <button className="button-secondary" type="button" onClick={() => void handleCreateReceipt()} disabled={creatingReceipt}>
                {creatingReceipt ? "Emitiendo..." : "Emitir comprobante"}
              </button>
            </div>
          </div>
          {receipts.length === 0 && <p className="form-status">No hay comprobante emitido para esta venta.</p>}
          <AdminTable
            rows={receipts}
            columns={[
              { label: "ID", render: (r: Receipt) => r.id },
              { label: "Número", render: (r: Receipt) => r.numero_comprobante },
              { label: "Tipo", render: (r: Receipt) => r.tipo },
              { label: "Estado", render: (r: Receipt) => r.estado },
              { label: "Fecha emisión", render: (r: Receipt) => formatDate(r.fecha_emision) },
              { label: "Total", render: (r: Receipt) => money(r.total) },
              { label: "Archivo URL", render: (r: Receipt) => r.archivo_url ? <a href={r.archivo_url} target="_blank" rel="noreferrer">Abrir</a> : "-" },
            ]}
            emptyMessage="No hay comprobantes para esta venta."
          />
        </section>
      )}
    </div>
  );
}
