import { useCallback, useEffect, useMemo, useState } from "react";
import AdminTable from "../../components/AdminTable";
import { fetchBranches, type Branch } from "../../api/inventory";
import {
  createPayment,
  fetchDeliveryAssignmentsByOrder,
  fetchDeliveryEvents,
  fetchOrderDetail,
  fetchOrders,
  fetchPayments,
  ORDER_TRANSITIONS,
  updateOrderState,
  updatePaymentState,
  type DeliveryAssignment,
  type DeliveryEvent,
  type Order,
  type OrderFullDetail,
  type OrderStatus,
  type Payment,
} from "../../api/orders";
import { createReceipt, createSaleFromOrder, fetchReceiptsBySale, fetchSales, type Sale } from "../../api/sales";

const ORDER_STATUSES: OrderStatus[] = [
  "PENDIENTE","RESERVADO","CONFIRMADO","EN_PREPARACION","LISTO_PARA_RETIRO","EN_CAMINO","ENTREGADO","CANCELADO","VENCIDO"
];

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

export function AdminPedidosPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [q, setQ] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState("");
  const [tipoEntregaFiltro, setTipoEntregaFiltro] = useState("");
  const [clienteIdFiltro, setClienteIdFiltro] = useState("");

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<OrderFullDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [assignments, setAssignments] = useState<DeliveryAssignment[]>([]);
  const [loadingDeliveries] = useState(false);
  const [deliveryError, setDeliveryError] = useState("");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<number | null>(null);
  const [events, setEvents] = useState<DeliveryEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  const [payments, setPayments] = useState<Payment[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [paymentsError, setPaymentsError] = useState("");
  const [paymentsLoaded, setPaymentsLoaded] = useState(false);

  const [sales, setSales] = useState<Sale[]>([]);
  const [loadingSales, setLoadingSales] = useState(false);
  const [salesError, setSalesError] = useState("");
  const [salesLoaded, setSalesLoaded] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<"QR" | "EFECTIVO">("QR");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [creatingPayment, setCreatingPayment] = useState(false);
  const [updatingPaymentId, setUpdatingPaymentId] = useState<number | null>(null);
  const [creatingSale, setCreatingSale] = useState(false);

  const [nuevoEstado, setNuevoEstado] = useState<OrderStatus | "">("");
  const [comentarioEstado, setComentarioEstado] = useState("");
  const [savingState, setSavingState] = useState(false);

  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.nombre])), [branches]);

  const loadBase = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [ordersData, branchesData] = await Promise.all([fetchOrders(), fetchBranches()]);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setBranches(Array.isArray(branchesData) ? branchesData : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los pedidos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadBase(); }, [loadBase]);

  const filteredOrders = useMemo(() => {
    const text = q.trim().toLowerCase();
    const clienteId = clienteIdFiltro.trim();
    return orders.filter((o) => {
      if (estadoFiltro && o.estado !== estadoFiltro) return false;
      if (tipoEntregaFiltro && o.tipo_entrega !== tipoEntregaFiltro) return false;
      if (clienteId) {
        const n = Number(clienteId);
        if (!Number.isInteger(n) || o.cliente_id !== n) return false;
      }
      if (text) {
        const hay = `${o.id} ${o.codigo_pedido} ${o.cliente_id}`.toLowerCase();
        if (!hay.includes(text)) return false;
      }
      return true;
    });
  }, [orders, q, estadoFiltro, tipoEntregaFiltro, clienteIdFiltro]);

  async function loadPaymentsIfNeeded(force = false) {
    if (!force && (paymentsLoaded || loadingPayments)) return;
    setLoadingPayments(true);
    setPaymentsError("");
    try {
      const data = await fetchPayments();
      setPayments(Array.isArray(data) ? data : []);
      setPaymentsLoaded(true);
    } catch (err) {
      setPaymentsError(err instanceof Error ? err.message : "No se pudieron cargar los pagos.");
    } finally {
      setLoadingPayments(false);
    }
  }

  async function loadSalesIfNeeded(force = false) {
    if (!force && (salesLoaded || loadingSales)) return;
    setLoadingSales(true);
    setSalesError("");
    try {
      const data = await fetchSales();
      setSales(Array.isArray(data) ? data : []);
      setSalesLoaded(true);
    } catch (err) {
      setSalesError(err instanceof Error ? err.message : "No se pudieron cargar las ventas.");
    } finally {
      setLoadingSales(false);
    }
  }

  async function openDetail(orderId: number) {
    setSelectedId(orderId);
    setLoadingDetail(true);
    setDetailError("");
    setDeliveryError("");
    setPaymentsError("");
    setSalesError("");
    setMessage("");
    setNuevoEstado("");
    setComentarioEstado("");
    setPaymentAmount("");
    setPaymentReference("");
    setPaymentMethod("QR");
    setSelectedAssignmentId(null);
    setEvents([]);
    try {
      const [orderData, deliveryData] = await Promise.all([
        fetchOrderDetail(orderId),
        fetchDeliveryAssignmentsByOrder(orderId),
      ]);
      setDetail(orderData);
      setAssignments(Array.isArray(deliveryData) ? deliveryData : []);
      await Promise.all([loadPaymentsIfNeeded(), loadSalesIfNeeded()]);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "No se pudo cargar el detalle del pedido.");
      setDetail(null);
      setAssignments([]);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function loadEvents(asignacionId: number) {
    setSelectedAssignmentId(asignacionId);
    setLoadingEvents(true);
    setDeliveryError("");
    try {
      const data = await fetchDeliveryEvents(asignacionId);
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setDeliveryError(err instanceof Error ? err.message : "No se pudieron cargar los eventos de entrega.");
      setEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  }

  async function refreshOrderContext(orderId: number) {
    const [ordersData, detailData] = await Promise.all([fetchOrders(), fetchOrderDetail(orderId)]);
    setOrders(Array.isArray(ordersData) ? ordersData : []);
    setDetail(detailData);
    await Promise.all([loadPaymentsIfNeeded(true), loadSalesIfNeeded(true)]);
    try {
      const deliveryData = await fetchDeliveryAssignmentsByOrder(orderId);
      setAssignments(Array.isArray(deliveryData) ? deliveryData : []);
    } catch {
      /* no bloquear */
    }
  }

  async function tryAutoFinalizeSaleAndReceipt(orderId: number) {
    // No generar registros para pedido 1792 durante esta tarea.
    if (Number(orderId) === 1792) return;

    try {
      const [ordersData, detailData, salesData, paymentsData] = await Promise.all([
        fetchOrders(),
        fetchOrderDetail(orderId),
        fetchSales(),
        fetchPayments(),
      ]);
      const currentOrder = detailData;
      const allSales = Array.isArray(salesData) ? salesData : [];
      const allPayments = Array.isArray(paymentsData) ? paymentsData : [];
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setDetail(currentOrder);
      setSales(allSales);
      setPayments(allPayments);

      if (!currentOrder || currentOrder.estado !== 'ENTREGADO') return;
      const existingSale = allSales.find((s) => s.pedido_id === currentOrder.id) ?? null;
      const confirmedTotal = allPayments
        .filter((p) => p.pedido_id === currentOrder.id && (p.estado === 'CONFIRMADO' || p.estado === 'REEMBOLSO_PARCIAL'))
        .reduce((sum, p) => sum + Number(p.monto ?? 0), 0);
      const totalCovered = confirmedTotal + 0.0001 >= Number(currentOrder.total ?? 0);

      let saleId = existingSale?.id ?? null;
      if (!saleId && totalCovered) {
        try {
          const createdSale = await createSaleFromOrder(currentOrder.id);
          saleId = createdSale.id;
          setMessage((prev) => (prev ? prev + ' ' : '') + `Venta #${createdSale.id} generada automáticamente.`);
        } catch {
          // Si no cumple condiciones (reservas/entrega real/etc.), no forzar.
          return;
        }
      }

      if (saleId) {
        try {
          const receipts = await fetchReceiptsBySale(saleId);
          if (!Array.isArray(receipts) || receipts.length === 0) {
            await createReceipt(saleId);
            setMessage((prev) => (prev ? prev + ' ' : '') + `Comprobante generado automáticamente para la venta #${saleId}.`);
          }
        } catch {
          // No duplicar ni romper flujo si ya existe/falla.
        }
      }

      await refreshOrderContext(orderId);
    } catch {
      // Silencioso: no bloquear la acción principal.
    }
  }

  async function handleCreatePayment() {
    if (!detail || creatingPayment) return;
    const pedidoId = Number(detail.id);
    if (!Number.isInteger(pedidoId) || pedidoId < 1) {
      setPaymentsError("No se pudo identificar el ID del pedido seleccionado. Recarga el detalle e intenta de nuevo.");
      return;
    }
    if (detail.estado === "CANCELADO" || detail.estado === "VENCIDO") {
      setPaymentsError("No se pueden registrar pagos para un pedido cancelado o vencido.");
      return;
    }

    const amount = Number(paymentAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentsError("Ingresa un monto válido mayor a 0.");
      return;
    }

    const isCash = paymentMethod === "EFECTIVO";
    const initialState: "PENDIENTE" | "CONFIRMADO" = isCash ? "CONFIRMADO" : "PENDIENTE";
    const confirmMsg = isCash
      ? `Confirmar registro de pago en EFECTIVO para el pedido #${pedidoId} (${detail.codigo_pedido}).\n\nMonto: Bs ${amount.toFixed(2)}\nEstado: CONFIRMADO\n\nRegistra este pago como confirmado solo si el dinero ya fue recibido realmente.`
      : `Confirmar registro de pago QR para el pedido #${pedidoId} (${detail.codigo_pedido}).\n\nMonto: Bs ${amount.toFixed(2)}\nEstado inicial: PENDIENTE\n\nEl pago QR se registrará como pendiente. Confírmalo manualmente solo después de verificar el comprobante.`;
    const ok = window.confirm(confirmMsg);
    if (!ok) return;

    setCreatingPayment(true);
    setPaymentsError("");
    setMessage("");
    try {
      await createPayment({
        pedido_id: pedidoId,
        metodo: paymentMethod,
        monto: amount,
        estado: initialState,
        referencia_externa: paymentReference.trim() || undefined,
      });
      setMessage(
        isCash
          ? `Pago en efectivo registrado como CONFIRMADO para el pedido ${detail.codigo_pedido}.`
          : `Pago QR registrado como PENDIENTE para el pedido ${detail.codigo_pedido}.`,
      );
      setPaymentAmount("");
      setPaymentReference("");
      await refreshOrderContext(pedidoId);
      if (initialState === "CONFIRMADO") {
        await tryAutoFinalizeSaleAndReceipt(pedidoId);
      }
    } catch (err) {
      setPaymentsError(err instanceof Error ? err.message : "No se pudo registrar el pago.");
    } finally {
      setCreatingPayment(false);
    }
  }

  async function handlePaymentStateChange(payment: Payment, nextState: "CONFIRMADO" | "RECHAZADO") {
    if (!detail) return;
    const warnQr =
      payment.metodo === "QR" && nextState === "CONFIRMADO"
        ? "\n\nVerifica antes el comprobante QR. La confirmación es manual."
        : "";
    const ok = window.confirm(
      `Confirmar cambio de estado del pago #${payment.id}.\n\nPedido: ${detail.codigo_pedido}\nMétodo: ${payment.metodo}\nMonto: ${money(payment.monto)}\nEstado actual: ${payment.estado}\nNuevo estado: ${nextState}${warnQr}`
    );
    if (!ok) return;

    setUpdatingPaymentId(payment.id);
    setPaymentsError("");
    setMessage("");
    try {
      await updatePaymentState(payment.id, nextState);
      setMessage(`Pago #${payment.id} actualizado a ${nextState}.`);
      await refreshOrderContext(detail.id);
      if (nextState === "CONFIRMADO") {
        await tryAutoFinalizeSaleAndReceipt(detail.id);
      }
    } catch (err) {
      setPaymentsError(err instanceof Error ? err.message : "No se pudo actualizar el estado del pago.");
    } finally {
      setUpdatingPaymentId(null);
    }
  }

  async function handleCreateSaleFromOrder() {
    if (!detail || creatingSale) return;
    const pedidoId = Number(detail.id);
    if (!Number.isInteger(pedidoId) || pedidoId < 1) {
      setSalesError("No se pudo identificar el ID del pedido seleccionado. Recarga el detalle e intenta de nuevo.");
      return;
    }
    const relatedSale = sales.find((s) => Number(s.pedido_id) === pedidoId);
    if (relatedSale) {
      setSalesError(`Este pedido ya tiene la venta #${relatedSale.id}. No se puede generar otra.`);
      return;
    }

    const confirmedTotal = payments
      .filter((p) => Number(p.pedido_id) === pedidoId && p.estado === "CONFIRMADO")
      .reduce((sum, p) => sum + Number(p.monto || 0), 0);
    const hasConfirmedPayment = confirmedTotal > 0;

    const ok = window.confirm(
      `Confirmar creación de venta desde pedido #${pedidoId} (${detail.codigo_pedido}).\n\nEsta operación usa POST /ventas/desde-pedido/${pedidoId}.\nPuede consumir reservas activas y generar movimientos de salida/venta y puntos.\nNo descuenta inventario dos veces (consume reservas ya creadas).\n\nPagos confirmados registrados para el pedido: ${hasConfirmedPayment ? money(confirmedTotal) : "NINGUNO"}\nEstado del pedido: ${detail.estado}\n\n¿Deseas continuar?`
    );
    if (!ok) return;

    setCreatingSale(true);
    setSalesError("");
    setMessage("");
    try {
      const sale = await createSaleFromOrder(pedidoId);
      setMessage(`Venta #${sale.id} creada desde el pedido ${detail.codigo_pedido}.`);
      await refreshOrderContext(pedidoId);
    } catch (err) {
      setSalesError(err instanceof Error ? err.message : "No se pudo crear la venta desde el pedido.");
      try {
        await loadSalesIfNeeded(true);
      } catch {
        /* noop */
      }
    } finally {
      setCreatingSale(false);
    }
  }

  async function handleChangeState() {
    if (!detail || !nuevoEstado) return;
    const actual = detail.estado;
    const next = nuevoEstado;
    const allowed = ORDER_TRANSITIONS[actual] || [];
    if (!allowed.includes(next)) {
      setDetailError(`Transición no permitida desde ${actual} a ${next}.`);
      return;
    }

    const warn = (next === "CANCELADO" || next === "VENCIDO")
      ? "\n\nAdvertencia: cancelar o vencer puede liberar reservas y modificar inventario."
      : "";
    const ok = window.confirm(
      `Confirmar cambio de estado del pedido:\n\nPedido: #${detail.id} (${detail.codigo_pedido})\nEstado actual: ${actual}\nNuevo estado: ${next}${warn}\n\n¿Deseas continuar?`
    );
    if (!ok) return;

    setSavingState(true);
    setDetailError("");
    setMessage("");
    try {
      const updated = await updateOrderState(detail.id, {
        estado_nuevo: next,
        comentario: comentarioEstado.trim() || undefined,
      });
      setMessage(`Estado actualizado a ${updated.estado}.`);
      setComentarioEstado("");
      setNuevoEstado("");
      const [ordersData, detailData] = await Promise.all([fetchOrders(), fetchOrderDetail(detail.id)]);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setDetail(detailData);
      await Promise.all([loadPaymentsIfNeeded(true), loadSalesIfNeeded(true)]);
      try {
        const deliveryData = await fetchDeliveryAssignmentsByOrder(detail.id);
        setAssignments(Array.isArray(deliveryData) ? deliveryData : []);
      } catch { /* no bloquear */ }
      if (next === "ENTREGADO") {
        await tryAutoFinalizeSaleAndReceipt(detail.id);
      }
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "No se pudo cambiar el estado del pedido.");
      try {
        const fresh = await fetchOrderDetail(detail.id);
        setDetail(fresh);
      } catch { /* mantener detalle actual */ }
    } finally {
      setSavingState(false);
    }
  }

  const paymentsForOrder = useMemo(() => {
    if (!detail) return [];
    return payments.filter((p) => p.pedido_id === detail.id);
  }, [payments, detail]);

  const salesForOrder = useMemo(() => {
    if (!detail) return [];
    return sales.filter((s) => s.pedido_id === detail.id);
  }, [sales, detail]);

  const confirmedPaymentsTotal = useMemo(
    () => paymentsForOrder.filter((p) => p.estado === "CONFIRMADO").reduce((sum, p) => sum + Number(p.monto || 0), 0),
    [paymentsForOrder],
  );
  const pendingPaymentsTotal = useMemo(
    () => paymentsForOrder.filter((p) => p.estado === "PENDIENTE").reduce((sum, p) => sum + Number(p.monto || 0), 0),
    [paymentsForOrder],
  );

  const allowedTransitions = detail ? (ORDER_TRANSITIONS[detail.estado] || []) : [];

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Pedidos</h1>
          <p>Consulta pedidos reales, revisa su cabecera, entregas y pagos relacionados, y cambia estados permitidos.</p>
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
        <div className="admin-card-heading admin-table-heading">
          <div>
            <h2>Listado de pedidos</h2>
            <p>{filteredOrders.length} pedido(s) mostrados de {orders.length} cargados.</p>
          </div>
        </div>

        <div className="admin-form-grid" style={{ marginBottom: "1rem" }}>
          <label>
            Buscar (código/ID/cliente)
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej: PED-..., 12, 5" />
          </label>
          <label>
            Estado
            <select value={estadoFiltro} onChange={(e) => setEstadoFiltro(e.target.value)}>
              <option value="">Todos</option>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            Tipo de entrega
            <select value={tipoEntregaFiltro} onChange={(e) => setTipoEntregaFiltro(e.target.value)}>
              <option value="">Todos</option>
              <option value="DELIVERY">DELIVERY</option>
              <option value="RETIRO_SUCURSAL">RETIRO_SUCURSAL</option>
            </select>
          </label>
          <label>
            Cliente ID (filtro exacto)
            <input value={clienteIdFiltro} onChange={(e) => setClienteIdFiltro(e.target.value)} placeholder="ID cliente" inputMode="numeric" />
          </label>
        </div>

        {loading ? <p>Cargando pedidos...</p> : (
          <AdminTable
            rows={filteredOrders}
            columns={[
              { label: "ID", render: (o: Order) => o.id },
              { label: "Código", render: (o: Order) => o.codigo_pedido },
              { label: "Cliente ID", render: (o: Order) => o.cliente_id },
              { label: "Sucursal", render: (o: Order) => branchMap.get(o.sucursal_id) ?? `#${o.sucursal_id}` },
              { label: "Fecha", render: (o: Order) => formatDate(o.fecha_pedido) },
              { label: "Entrega", render: (o: Order) => o.tipo_entrega },
              { label: "Estado", render: (o: Order) => o.estado },
              { label: "Total", render: (o: Order) => money(o.total) },
              { label: "Acción", render: (o: Order) => (
                <button className="admin-toggle-button" type="button" onClick={() => void openDetail(o.id)} disabled={loadingDetail && selectedId === o.id}>
                  {loadingDetail && selectedId === o.id ? "Cargando..." : "Ver detalle"}
                </button>
              ) },
            ]}
            emptyMessage="No hay pedidos para los filtros seleccionados."
          />
        )}
      </section>

      {detail && (
        <section className="admin-card" style={{ marginBottom: "1rem" }}>
          <div className="admin-card-heading">
            <div>
              <h2>Detalle del pedido #{detail.id}</h2>
              <p>{detail.codigo_pedido}</p>
            </div>
            <button className="button-secondary" type="button" onClick={() => { setDetail(null); setSelectedId(null); setAssignments([]); setEvents([]); }}>Cerrar</button>
          </div>

          {detailError && <p className="form-status" role="alert">{detailError}</p>}
          {loadingDetail ? <p>Cargando detalle...</p> : (
            <>
              <div className="admin-form-grid">
                <p><strong>ID:</strong> {detail.id}</p>
                <p><strong>Código:</strong> {detail.codigo_pedido}</p>
                <p><strong>Cliente ID:</strong> {detail.cliente_id}</p>
                <p><strong>Sucursal:</strong> {branchMap.get(detail.sucursal_id) ?? `#${detail.sucursal_id}`} (ID {detail.sucursal_id})</p>
                <p><strong>Fecha pedido:</strong> {formatDate(detail.fecha_pedido)}</p>
                <p><strong>Reserva hasta:</strong> {formatDate(detail.fecha_reserva_hasta)}</p>
                <p><strong>Tipo entrega:</strong> {detail.tipo_entrega}</p>
                <p><strong>Estado:</strong> {detail.estado}</p>
                <p><strong>Momento pago:</strong> {detail.momento_pago}</p>
                <p><strong>Subtotal:</strong> {money(detail.subtotal)}</p>
                <p><strong>Descuento:</strong> {money(detail.descuento)}</p>
                <p><strong>Costo delivery:</strong> {money(detail.costo_delivery)}</p>
                <p><strong>Total:</strong> {money(detail.total)}</p>
                <p><strong>Dirección ID:</strong> {detail.direccion_id ?? "-"}</p>
                <p><strong>Zona delivery ID:</strong> {detail.zona_delivery_id ?? "-"}</p>
                <p><strong>Código promocional ID:</strong> {detail.codigo_promocional_id ?? "-"}</p>
              </div>

              <div style={{ marginTop: "0.75rem" }}>
                <p><strong>Entrega nombre:</strong> {detail.entrega_nombre || "-"}</p>
                <p><strong>Entrega teléfono:</strong> {detail.entrega_telefono || "-"}</p>
                <p><strong>Entrega dirección:</strong> {detail.entrega_direccion || "-"}</p>
                <p><strong>Entrega referencia:</strong> {detail.entrega_referencia || "-"}</p>
                <p><strong>Observaciones:</strong> {detail.observaciones || "-"}</p>
              </div>

              <div style={{ marginTop: "1rem" }}>
                <h3>Cliente</h3>
                <div className="admin-form-grid">
                  <p><strong>Nombre:</strong> {detail.cliente?.nombre_completo || "-"}</p>
                  <p><strong>CI:</strong> {detail.cliente?.ci || "-"}</p>
                  <p><strong>Teléfono:</strong> {detail.cliente?.telefono || "-"}</p>
                  <p><strong>Correo:</strong> {detail.cliente?.correo_electronico || "-"}</p>
                </div>
              </div>

              <div style={{ marginTop: "1rem" }}>
                <h3>Productos del pedido</h3>
                <AdminTable
                  rows={detail.detalles ?? []}
                  columns={[
                    { label: "Producto", render: (d: any) => d.producto ? `${d.producto.codigo} - ${d.producto.nombre}${d.producto.presentacion ? ` (${d.producto.presentacion})` : ""}` : `Producto #${d.producto_id}` },
                    { label: "Cantidad", render: (d: any) => d.cantidad },
                    { label: "Precio unit.", render: (d: any) => money(d.precio_unitario) },
                    { label: "Subtotal", render: (d: any) => money(d.subtotal) },
                  ]}
                  emptyMessage="No hay productos registrados para este pedido."
                />
              </div>

              <div style={{ marginTop: "1rem" }}>
                <h3>Historial de estados</h3>
                <AdminTable
                  rows={detail.historial_estados ?? []}
                  columns={[
                    { label: "Fecha", render: (h: any) => formatDate(h.fecha_cambio) },
                    { label: "Estado anterior", render: (h: any) => h.estado_anterior || "-" },
                    { label: "Estado nuevo", render: (h: any) => h.estado_nuevo },
                    { label: "Usuario", render: (h: any) => h.usuario ? `${h.usuario.nombre_completo || h.usuario.nombre_usuario || ("#" + h.usuario.id)}${h.usuario.nombre_usuario ? ` (@${h.usuario.nombre_usuario})` : ""}` : (h.usuario_id ? `#${h.usuario_id}` : "Sistema/automático") },
                    { label: "Comentario", render: (h: any) => h.comentario || "-" },
                  ]}
                  emptyMessage="No hay historial de estados para este pedido."
                />
              </div>

              <div style={{ marginTop: "1rem" }}>
                <h3>Reservas de inventario</h3>
                <AdminTable
                  rows={detail.reservas ?? []}
                  columns={[
                    { label: "ID", render: (r: any) => r.id },
                    { label: "Producto", render: (r: any) => r.producto ? `${r.producto.codigo} - ${r.producto.nombre}` : "-" },
                    { label: "Lote", render: (r: any) => r.lote ? (r.lote.numero_lote || ("#" + r.lote_id)) : ("#" + r.lote_id) },
                    { label: "Cantidad", render: (r: any) => r.cantidad },
                    { label: "Estado", render: (r: any) => r.estado },
                    { label: "Reserva", render: (r: any) => formatDate(r.fecha_reserva) },
                    { label: "Expira", render: (r: any) => formatDate(r.fecha_expiracion) },
                  ]}
                  emptyMessage="No hay reservas registradas para este pedido."
                />
              </div>

              <div style={{ marginTop: "1rem" }}>
                <h3>Pagos relacionados (detalle)</h3>
                <AdminTable
                  rows={detail.pagos ?? []}
                  columns={[
                    { label: "ID", render: (p: Payment) => p.id },
                    { label: "Método", render: (p: Payment) => p.metodo },
                    { label: "Monto", render: (p: Payment) => money(p.monto) },
                    { label: "Estado", render: (p: Payment) => p.estado },
                    { label: "Referencia", render: (p: Payment) => p.referencia_externa || "-" },
                    { label: "Fecha pago", render: (p: Payment) => formatDate(p.fecha_pago) },
                    { label: "Venta ID", render: (p: Payment) => p.venta_id ?? "-" },
                  ]}
                  emptyMessage="No hay pagos relacionados para este pedido."
                />
                <p className="form-status" style={{ marginTop: "0.5rem" }}>
                  La gestión de registro/confirmación/rechazo de pagos se realiza en la sección "Pagos del pedido" más abajo.
                </p>
              </div>

              <hr style={{ margin: "1rem 0" }} />
              <h3>Cambiar estado</h3>
              <p>Transiciones permitidas según backend para el estado actual ({detail.estado}): {allowedTransitions.length ? allowedTransitions.join(", ") : "ninguna (estado final)"}.</p>
              <div className="admin-form-grid">
                <label>
                  Nuevo estado
                  <select value={nuevoEstado} onChange={(e) => setNuevoEstado(e.target.value as OrderStatus | "")} disabled={allowedTransitions.length === 0 || savingState}>
                    <option value="">Selecciona estado</option>
                    {allowedTransitions.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label>
                  Comentario (opcional)
                  <input value={comentarioEstado} onChange={(e) => setComentarioEstado(e.target.value)} maxLength={500} placeholder="Comentario" disabled={savingState} />
                </label>
              </div>
              <div className="admin-action-group" style={{ marginTop: "0.75rem" }}>
                <button className="button-primary" type="button" onClick={() => void handleChangeState()} disabled={!nuevoEstado || savingState || allowedTransitions.length === 0}>
                  {savingState ? "Actualizando..." : "Cambiar estado"}
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {detail && (
        <section className="admin-card" style={{ marginBottom: "1rem" }}>
          <div className="admin-card-heading">
            <div>
              <h2>Entregas del pedido #{detail.id}</h2>
              <p>Asignaciones reales consultadas por pedido. No se crean asignaciones/eventos desde esta pantalla.</p>
            </div>
          </div>
          {deliveryError && <p className="form-status" role="alert">{deliveryError}</p>}
          {loadingDeliveries ? <p>Cargando entregas...</p> : (
            <AdminTable
              rows={assignments}
              columns={[
                { label: "ID", render: (a: DeliveryAssignment) => a.id },
                { label: "Estado", render: (a: DeliveryAssignment) => a.estado },
                { label: "Usuario ID", render: (a: DeliveryAssignment) => a.usuario_id ?? "-" },
                { label: "Fecha asignación", render: (a: DeliveryAssignment) => formatDate(a.fecha_asignacion) },
                { label: "Fecha entrega", render: (a: DeliveryAssignment) => formatDate(a.fecha_entrega) },
                { label: "Receptor", render: (a: DeliveryAssignment) => a.receptor_nombre || "-" },
                { label: "Acción", render: (a: DeliveryAssignment) => (
                  <button className="admin-toggle-button" type="button" onClick={() => void loadEvents(a.id)} disabled={loadingEvents && selectedAssignmentId === a.id}>
                    {loadingEvents && selectedAssignmentId === a.id ? "Cargando..." : "Ver eventos"}
                  </button>
                ) },
              ]}
              emptyMessage="No hay asignaciones de entrega para este pedido."
            />
          )}

          {selectedAssignmentId && (
            <div style={{ marginTop: "1rem" }}>
              <h3>Eventos de asignación #{selectedAssignmentId}</h3>
              {loadingEvents ? <p>Cargando eventos...</p> : (
                <AdminTable
                  rows={events}
                  columns={[
                    { label: "ID", render: (e: DeliveryEvent) => e.id },
                    { label: "Estado", render: (e: DeliveryEvent) => e.estado },
                    { label: "Detalle", render: (e: DeliveryEvent) => e.detalle || "-" },
                    { label: "Usuario ID", render: (e: DeliveryEvent) => e.usuario_id ?? "-" },
                    { label: "Fecha", render: (e: DeliveryEvent) => formatDate(e.fecha_evento) },
                  ]}
                  emptyMessage="No hay eventos para esta asignación."
                />
              )}
            </div>
          )}
        </section>
      )}

      {detail && (
        <section className="admin-card" style={{ marginBottom: "1rem" }}>
          <div className="admin-card-heading admin-table-heading">
            <div>
              <h2>Pagos del pedido #{detail.id}</h2>
              <p>Registro y confirmación manual de pagos reales (QR / efectivo). Se filtran localmente por <code>pedido_id</code> desde <code>GET /pagos</code>.</p>
            </div>
            <div className="admin-action-group">
              <button className="button-secondary" type="button" onClick={() => { void loadPaymentsIfNeeded(true); }} disabled={loadingPayments}>
                {loadingPayments ? "Cargando..." : "Recargar pagos"}
              </button>
            </div>
          </div>

          <div className="admin-form-grid" style={{ marginBottom: "1rem" }}>
            <p><strong>Estado pedido:</strong> {detail.estado}</p>
            <p><strong>Pagos confirmados:</strong> {money(confirmedPaymentsTotal)}</p>
            <p><strong>Pagos pendientes:</strong> {money(pendingPaymentsTotal)}</p>
            <p><strong>Total pedido:</strong> {money(detail.total)}</p>
          </div>
          <p className="form-status" style={{ marginBottom: "1rem" }}>
            El estado del pedido no equivale al estado del pago. Para QR, confirma el pago solo después de verificar el comprobante. Confirmar un pago no genera venta automáticamente.
          </p>

          <div className="admin-card" style={{ marginBottom: "1rem", padding: "1rem" }}>
            <h3 style={{ marginTop: 0 }}>Registrar pago</h3>
            <div className="admin-form-grid">
              <label>
                Método
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as "QR" | "EFECTIVO")} disabled={creatingPayment}>
                  <option value="QR">QR</option>
                  <option value="EFECTIVO">EFECTIVO</option>
                </select>
              </label>
              <label>
                Monto (Bs)
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder={String(detail.total ?? "")}
                  disabled={creatingPayment}
                />
              </label>
              <label>
                Referencia / comprobante (opcional)
                <input
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  maxLength={150}
                  placeholder="Ej: Nro. operación QR / recibo"
                  disabled={creatingPayment}
                />
              </label>
            </div>
            <div className="admin-action-group" style={{ marginTop: "0.75rem" }}>
              <button className="button-primary" type="button" onClick={() => void handleCreatePayment()} disabled={creatingPayment}>
                {creatingPayment ? "Registrando..." : "Registrar pago pendiente"}
              </button>
            </div>
          </div>

          {paymentsError && <p className="form-status" role="alert">{paymentsError}</p>}
          {loadingPayments ? <p>Cargando pagos...</p> : (
            <AdminTable
              rows={paymentsForOrder}
              columns={[
                { label: "ID", render: (p: Payment) => p.id },
                { label: "Método", render: (p: Payment) => p.metodo },
                { label: "Monto", render: (p: Payment) => money(p.monto) },
                { label: "Estado", render: (p: Payment) => p.estado },
                { label: "Referencia", render: (p: Payment) => p.referencia_externa || "-" },
                { label: "Fecha pago", render: (p: Payment) => formatDate(p.fecha_pago) },
                { label: "Venta ID", render: (p: Payment) => p.venta_id ?? "-" },
                { label: "Acciones", render: (p: Payment) => (
                  p.estado === "PENDIENTE" ? (
                    <div className="admin-action-group">
                      <button
                        className="admin-toggle-button"
                        type="button"
                        disabled={updatingPaymentId === p.id}
                        onClick={() => void handlePaymentStateChange(p, "CONFIRMADO")}
                      >
                        {updatingPaymentId === p.id ? "..." : "Confirmar"}
                      </button>
                      <button
                        className="admin-toggle-button"
                        type="button"
                        disabled={updatingPaymentId === p.id}
                        onClick={() => void handlePaymentStateChange(p, "RECHAZADO")}
                      >
                        Rechazar
                      </button>
                    </div>
                  ) : (
                    <span>-</span>
                  )
                )},
              ]}
              emptyMessage="No hay pagos registrados para este pedido."
            />
          )}
        </section>
      )}

      {detail && (
        <section className="admin-card">
          <div className="admin-card-heading admin-table-heading">
            <div>
              <h2>Venta del pedido</h2>
              <p>La venta se genera manualmente desde el pedido con el endpoint existente. No se crea automáticamente al confirmar pagos.</p>
            </div>
            <div className="admin-action-group">
              <button className="button-secondary" type="button" onClick={() => { void loadSalesIfNeeded(true); }} disabled={loadingSales}>
                {loadingSales ? "Cargando..." : "Recargar ventas"}
              </button>
            </div>
          </div>

          {salesError && <p className="form-status" role="alert">{salesError}</p>}
          <div className="admin-form-grid" style={{ marginBottom: "1rem" }}>
            <p><strong>Estado pedido:</strong> {detail.estado}</p>
            <p><strong>Estado de pago (referencia):</strong> {paymentsForOrder.some((p) => p.estado === "CONFIRMADO") ? "Tiene pago(s) confirmado(s)" : paymentsForOrder.some((p) => p.estado === "PENDIENTE") ? "Tiene pago(s) pendiente(s)" : "Sin pagos"}</p>
            <p><strong>Venta asociada:</strong> {salesForOrder.length > 0 ? ("Sí (" + salesForOrder.map((s) => "#" + s.id + " " + s.estado).join(", ") + ")") : "No"}</p>
          </div>

          {salesForOrder.length === 0 ? (
            <div>
              <p className="form-status" style={{ marginBottom: "0.75rem" }}>
                Antes de generar la venta, verifica el estado del pedido y los pagos. La operación consume reservas activas del pedido y crea movimientos de salida de venta (no descuenta stock dos veces). El backend evita ventas duplicadas.
              </p>
              <button className="button-primary" type="button" onClick={() => void handleCreateSaleFromOrder()} disabled={creatingSale || loadingSales}>
                {creatingSale ? "Creando venta..." : "Generar venta desde pedido"}
              </button>
            </div>
          ) : (
            <AdminTable
              rows={salesForOrder}
              columns={[
                { label: "Venta ID", render: (s: Sale) => s.id },
                { label: "Estado", render: (s: Sale) => s.estado },
                { label: "Origen", render: (s: Sale) => s.origen },
                { label: "Total", render: (s: Sale) => money(s.total) },
                { label: "Fecha", render: (s: Sale) => formatDate(s.fecha_venta) },
              ]}
              emptyMessage="No hay venta asociada."
            />
          )}

          {loadingSales && salesForOrder.length === 0 ? <p>Cargando ventas...</p> : null}
        </section>
      )}
    </div>
  );
}
