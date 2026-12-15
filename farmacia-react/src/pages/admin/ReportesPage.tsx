import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AdminTable from "../../components/AdminTable";
import { apiRequestBlob } from "../../api/client";
import { apiRequest } from "../../api/client";
import { fetchProducts } from "../../api/catalog";
import type { Producto } from "../../types/types";
import {
  fetchExpiringProducts,
  fetchFrequentCustomers,
  fetchLowStockAlerts,
  fetchPaymentsByMethod,
  fetchPendingOrders,
  fetchPendingPayments,
  fetchMonthlySales,
  fetchPurchasesBySupplier,
  fetchSalesReport,
  fetchTopProducts,
  type ExpiringProductRow,
  type FrequentCustomerRow,
  type LowStockRow,
  type PaymentByMethodRow,
  type PendingOrderRow,
  type PendingPaymentRow,
  type MonthlySalesRow,
  type PurchaseBySupplierRow,
  type SalesProductReportRow,
  type SalesReportRow,
  type TopProductRow,
} from "../../api/reports";

const MONTH_NAMES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
function monthLabel(gestion: number, mes: number) {
  const name = MONTH_NAMES[Math.max(0, Math.min(11, mes - 1))] ?? String(mes);
  return `${name} ${gestion}`;
}

function toNum(v: unknown) {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

export function ReportesPage() {
  const [loading, setLoading] = useState(true);
  const [monthly, setMonthly] = useState<MonthlySalesRow[]>([]);
  const [salesChartMonths, setSalesChartMonths] = useState<6 | 12>(6);
  const [error, setError] = useState("");

  const [topProducts, setTopProducts] = useState<TopProductRow[]>([]);
  const [expiring, setExpiring] = useState<ExpiringProductRow[]>([]);
  const [lowStock, setLowStock] = useState<LowStockRow[]>([]);
  const [pendingOrders, setPendingOrders] = useState<PendingOrderRow[]>([]);
  const [pendingPayments, setPendingPayments] = useState<PendingPaymentRow[]>([]);
  const [paymentsByMethod, setPaymentsByMethod] = useState<PaymentByMethodRow[]>([]);
  const [frequentCustomers, setFrequentCustomers] = useState<FrequentCustomerRow[]>([]);

  // Ventas (reporte detallado)
  const [salesRows, setSalesRows] = useState<SalesReportRow[]>([]);
  const [salesProducts, setSalesProducts] = useState<SalesProductReportRow[]>([]);
  const [salesSummary, setSalesSummary] = useState({ totalVentas: 0, cantidadProductos: 0, importeTotal: 0, ticketPromedio: 0 });
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesError, setSalesError] = useState("");
  const [salesFechaInicio, setSalesFechaInicio] = useState("");
  const [salesFechaFin, setSalesFechaFin] = useState("");
  const [salesProductoId, setSalesProductoId] = useState("");
  const [salesEstado, setSalesEstado] = useState("");
  const [appliedSalesFilters, setAppliedSalesFilters] = useState<{ fechaInicio?: string; fechaFin?: string; productoId?: number; productoNombre?: string; estado?: string }>({});
  const [salesPdfLoading, setSalesPdfLoading] = useState(false);
  const [salesPdfError, setSalesPdfError] = useState("");
  const [salesPdfPreviewUrl, setSalesPdfPreviewUrl] = useState<string | null>(null);
  const [salesPdfPreviewOpen, setSalesPdfPreviewOpen] = useState(false);
  // Compras por proveedor
  const [purchaseRows, setPurchaseRows] = useState<PurchaseBySupplierRow[]>([]);
  const [purchaseLoading, setPurchaseLoading] = useState(false);
  const [purchaseError, setPurchaseError] = useState("");
  const [suppliers, setSuppliers] = useState<Array<{ id: number; nombre: string }>>([]);
  const [products, setProducts] = useState<Producto[]>([]);
  const [purchaseProveedorId, setPurchaseProveedorId] = useState("");
  const [purchaseProductoId, setPurchaseProductoId] = useState("");
  const [purchaseFechaInicio, setPurchaseFechaInicio] = useState("");
  const [purchaseFechaFin, setPurchaseFechaFin] = useState("");
  const [appliedPurchaseFilters, setAppliedPurchaseFilters] = useState<{ proveedorId?: number; productoId?: number; fechaInicio?: string; fechaFin?: string; proveedorNombre?: string; productoNombre?: string }>({});
  const [purchasePdfLoading, setPurchasePdfLoading] = useState(false);
  const [purchasePdfError, setPurchasePdfError] = useState("");
  const [purchasePdfPreviewUrl, setPurchasePdfPreviewUrl] = useState<string | null>(null);
  const [purchasePdfPreviewOpen, setPurchasePdfPreviewOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [m, tp, ex, ls, po, pp, pm, fc] = await Promise.all([
        fetchMonthlySales(),
        fetchTopProducts(),
        fetchExpiringProducts(),
        fetchLowStockAlerts(),
        fetchPendingOrders(),
        fetchPendingPayments(),
        fetchPaymentsByMethod(),
        fetchFrequentCustomers(),
      ]);
      setMonthly(Array.isArray(m) ? m : []);
      setTopProducts(Array.isArray(tp) ? tp : []);
      setExpiring(Array.isArray(ex) ? ex : []);
      setLowStock(Array.isArray(ls) ? ls : []);
      setPendingOrders(Array.isArray(po) ? po : []);
      setPendingPayments(Array.isArray(pp) ? pp : []);
      setPaymentsByMethod(Array.isArray(pm) ? pm : []);
      setFrequentCustomers(Array.isArray(fc) ? fc : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los reportes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    return () => { if (salesPdfPreviewUrl) URL.revokeObjectURL(salesPdfPreviewUrl); };
  }, [salesPdfPreviewUrl]);

  useEffect(() => {
    return () => { if (purchasePdfPreviewUrl) URL.revokeObjectURL(purchasePdfPreviewUrl); };
  }, [purchasePdfPreviewUrl]);




  const loadSalesReport = useCallback(async (filters: { fechaInicio?: string; fechaFin?: string; productoId?: number; productoNombre?: string; estado?: string } = {}) => {
    setSalesLoading(true);
    setSalesError("");
    try {
      const data = await fetchSalesReport(filters);
      setSalesRows(Array.isArray(data?.ventas) ? data.ventas : []);
      setSalesProducts(Array.isArray(data?.productosVendidos) ? data.productosVendidos : []);
      setSalesSummary({
        totalVentas: toNum(data?.resumen?.totalVentas),
        cantidadProductos: toNum(data?.resumen?.cantidadProductos),
        importeTotal: toNum(data?.resumen?.importeTotal),
        ticketPromedio: toNum(data?.resumen?.ticketPromedio),
      });
      setAppliedSalesFilters(filters);
    } catch (err) {
      setSalesError(err instanceof Error ? err.message : "No se pudo cargar el reporte de ventas.");
    } finally {
      setSalesLoading(false);
    }
  }, []);

  useEffect(() => { void loadSalesReport({}); }, [loadSalesReport]);

  function handleApplySalesFilters() {
    const productoId = salesProductoId ? Number(salesProductoId) : undefined;
    const productoNombre = productoId ? products.find((pr) => pr.id === productoId)?.nombre : undefined;
    void loadSalesReport({
      fechaInicio: salesFechaInicio || undefined,
      fechaFin: salesFechaFin || undefined,
      productoId: productoId && productoId > 0 ? productoId : undefined,
      productoNombre,
      estado: salesEstado || undefined,
    });
  }

  function handleClearSalesFilters() {
    setSalesFechaInicio("");
    setSalesFechaFin("");
    setSalesProductoId("");
    setSalesEstado("");
    void loadSalesReport({});
  }

  function buildSalesPdfParams(download: boolean) {
    const params = new URLSearchParams();
    if (appliedSalesFilters.fechaInicio) params.set("fechaInicio", appliedSalesFilters.fechaInicio);
    if (appliedSalesFilters.fechaFin) params.set("fechaFin", appliedSalesFilters.fechaFin);
    if (appliedSalesFilters.productoId) params.set("productoId", String(appliedSalesFilters.productoId));
    if (appliedSalesFilters.productoNombre) params.set("productoNombre", appliedSalesFilters.productoNombre);
    if (appliedSalesFilters.estado) params.set("estado", appliedSalesFilters.estado);
    if (download) params.set("download", "1");
    return params.toString();
  }

  async function handleDownloadSalesPdf() {
    setSalesPdfError("");
    setSalesPdfLoading(true);
    try {
      const blob = await apiRequestBlob(`/reportes/ventas-detalle/pdf?${buildSalesPdfParams(true)}`, { auth: true });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "reporte-ventas.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setSalesPdfError(err instanceof Error ? err.message : "No se pudo descargar el PDF de ventas.");
    } finally {
      setSalesPdfLoading(false);
    }
  }

  async function handleViewSalesPdf() {
    setSalesPdfError("");
    setSalesPdfLoading(true);
    try {
      const blob = await apiRequestBlob(`/reportes/ventas-detalle/pdf?${buildSalesPdfParams(false)}`, { auth: true });
      const url = URL.createObjectURL(blob);
      if (salesPdfPreviewUrl) URL.revokeObjectURL(salesPdfPreviewUrl);
      setSalesPdfPreviewUrl(url);
      setSalesPdfPreviewOpen(true);
    } catch (err) {
      setSalesPdfError(err instanceof Error ? err.message : "No se pudo cargar la vista previa del PDF de ventas.");
    } finally {
      setSalesPdfLoading(false);
    }
  }

  function closeSalesPdfPreview() {
    if (salesPdfPreviewUrl) URL.revokeObjectURL(salesPdfPreviewUrl);
    setSalesPdfPreviewUrl(null);
    setSalesPdfPreviewOpen(false);
  }

  const loadPurchaseOptions = useCallback(async () => {
    try {
      const [supRes, prodRes] = await Promise.all([
        apiRequest<any>("/proveedores?page=1&limit=100", { auth: true }),
        fetchProducts(),
      ]);
      const supItems = Array.isArray(supRes) ? supRes : (Array.isArray(supRes?.data) ? supRes.data : []);
      setSuppliers(supItems.map((s: any) => ({ id: Number(s.id), nombre: String(s.nombre ?? "") })).filter((s: any) => s.id && s.nombre));
      setProducts(Array.isArray(prodRes) ? prodRes : []);
    } catch {
      // No bloquear el resto de reportes si fallan filtros.
    }
  }, []);

  const loadPurchaseReport = useCallback(async (filters: { proveedorId?: number; productoId?: number; fechaInicio?: string; fechaFin?: string; proveedorNombre?: string; productoNombre?: string } = {}) => {
    setPurchaseLoading(true);
    setPurchaseError("");
    try {
      const rows = await fetchPurchasesBySupplier(filters);
      setPurchaseRows(Array.isArray(rows) ? rows : []);
      setAppliedPurchaseFilters(filters);
    } catch (err) {
      setPurchaseError(err instanceof Error ? err.message : "No se pudo cargar el reporte de compras.");
    } finally {
      setPurchaseLoading(false);
    }
  }, []);

  useEffect(() => { void loadPurchaseOptions(); }, [loadPurchaseOptions]);
  useEffect(() => { void loadPurchaseReport({}); }, [loadPurchaseReport]);

  function handleApplyPurchaseFilters() {
    const proveedorId = purchaseProveedorId ? Number(purchaseProveedorId) : undefined;
    const productoId = purchaseProductoId ? Number(purchaseProductoId) : undefined;
    const proveedorNombre = proveedorId ? suppliers.find((s) => s.id === proveedorId)?.nombre : undefined;
    const productoNombre = productoId ? products.find((p) => p.id === productoId)?.nombre : undefined;
    void loadPurchaseReport({
      proveedorId: proveedorId && proveedorId > 0 ? proveedorId : undefined,
      productoId: productoId && productoId > 0 ? productoId : undefined,
      fechaInicio: purchaseFechaInicio || undefined,
      fechaFin: purchaseFechaFin || undefined,
      proveedorNombre,
      productoNombre,
    });
  }

  function handleClearPurchaseFilters() {
    setPurchaseProveedorId("");
    setPurchaseProductoId("");
    setPurchaseFechaInicio("");
    setPurchaseFechaFin("");
    void loadPurchaseReport({});
  }

  function buildPurchasePdfParams(download: boolean) {
    const params = new URLSearchParams();
    if (appliedPurchaseFilters.proveedorId) params.set("proveedorId", String(appliedPurchaseFilters.proveedorId));
    if (appliedPurchaseFilters.productoId) params.set("productoId", String(appliedPurchaseFilters.productoId));
    if (appliedPurchaseFilters.fechaInicio) params.set("fechaInicio", appliedPurchaseFilters.fechaInicio);
    if (appliedPurchaseFilters.fechaFin) params.set("fechaFin", appliedPurchaseFilters.fechaFin);
    if (appliedPurchaseFilters.proveedorNombre) params.set("proveedorNombre", appliedPurchaseFilters.proveedorNombre);
    if (appliedPurchaseFilters.productoNombre) params.set("productoNombre", appliedPurchaseFilters.productoNombre);
    if (download) params.set("download", "1");
    return params.toString();
  }

  async function fetchPurchasePdfBlob(download: boolean) {
    const qs = buildPurchasePdfParams(download);
    return apiRequestBlob(`/reportes/compras-proveedores/pdf?${qs}`, { auth: true });
  }

  async function handleDownloadPurchasePdf() {
    setPurchasePdfError("");
    setPurchasePdfLoading(true);
    try {
      const blob = await fetchPurchasePdfBlob(true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "reporte-compras-proveedores.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setPurchasePdfError(err instanceof Error ? err.message : "No se pudo descargar el PDF de compras.");
    } finally {
      setPurchasePdfLoading(false);
    }
  }

  async function handleViewPurchasePdf() {
    setPurchasePdfError("");
    setPurchasePdfLoading(true);
    try {
      const blob = await fetchPurchasePdfBlob(false);
      const url = URL.createObjectURL(blob);
      if (purchasePdfPreviewUrl) URL.revokeObjectURL(purchasePdfPreviewUrl);
      setPurchasePdfPreviewUrl(url);
      setPurchasePdfPreviewOpen(true);
    } catch (err) {
      setPurchasePdfError(err instanceof Error ? err.message : "No se pudo cargar la vista previa del PDF.");
    } finally {
      setPurchasePdfLoading(false);
    }
  }

  function closePurchasePdfPreview() {
    if (purchasePdfPreviewUrl) URL.revokeObjectURL(purchasePdfPreviewUrl);
    setPurchasePdfPreviewUrl(null);
    setPurchasePdfPreviewOpen(false);
  }

  const salesMonthlyChart = useMemo(() => {
    const sorted = [...monthly].sort((a, b) => (toNum(a.gestion) - toNum(b.gestion)) || (toNum(a.mes) - toNum(b.mes)));
    return sorted.slice(-salesChartMonths);
  }, [monthly, salesChartMonths]);
  const salesMonthlyMax = Math.max(1, ...salesMonthlyChart.map((v) => toNum(v.total_ventas)));

  const purchaseByMonthChart = useMemo(() => {
    const map = new Map<string, { label: string; compras: Set<number>; importe: number; sort: number }>();
    for (const r of purchaseRows) {
      const d = new Date(r.fecha_compra);
      if (Number.isNaN(d.getTime())) continue;
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const key = `${y}-${String(m).padStart(2,'0')}`;
      const current = map.get(key) ?? { label: monthLabel(y, m), compras: new Set<number>(), importe: 0, sort: y * 100 + m };
      current.compras.add(Number(r.compra_id));
      current.importe += toNum(r.detalle_subtotal);
      map.set(key, current);
    }
    return Array.from(map.values()).sort((a,b)=>a.sort-b.sort).map((v)=>({ label:v.label, compras:v.compras.size, importe:v.importe }));
  }, [purchaseRows]);
  const purchaseMonthMaxImporte = Math.max(1, ...purchaseByMonthChart.map((v) => v.importe));
  const purchaseMonthMaxCompras = Math.max(1, ...purchaseByMonthChart.map((v) => v.compras));

  const purchaseMedicinesChart = useMemo(() => {
    const map = new Map<number, { nombre: string; cantidad: number }>();
    for (const r of purchaseRows) {
      const id = Number(r.producto_id);
      const current = map.get(id) ?? { nombre: `${r.producto_codigo} - ${r.producto_nombre}`, cantidad: 0 };
      current.cantidad += toNum(r.cantidad);
      map.set(id, current);
    }
    return Array.from(map.values()).sort((a,b)=>b.cantidad-a.cantidad).slice(0, 8);
  }, [purchaseRows]);
  const purchaseMedicineMax = Math.max(1, ...purchaseMedicinesChart.map((v) => v.cantidad));

  const purchaseTotals = useMemo(() => {
    const cantidad = purchaseRows.reduce((sum, r) => sum + toNum(r.cantidad), 0);
    const monto = purchaseRows.reduce((sum, r) => sum + toNum(r.detalle_subtotal), 0);
    const compras = new Set(purchaseRows.map((r) => Number(r.compra_id))).size;
    return { cantidad, monto, compras };
  }, [purchaseRows]);

  const purchaseByProviderRows = useMemo(() => {
    const map = new Map<number, { proveedor_id: number; proveedor_nombre: string; compras: Set<number>; cantidad: number; importe: number }>();
    for (const r of purchaseRows) {
      const id = Number(r.proveedor_id);
      const current = map.get(id) ?? { proveedor_id: id, proveedor_nombre: r.proveedor_nombre || '-', compras: new Set<number>(), cantidad: 0, importe: 0 };
      current.compras.add(Number(r.compra_id));
      current.cantidad += toNum(r.cantidad);
      current.importe += toNum(r.detalle_subtotal);
      map.set(id, current);
    }
    return Array.from(map.values())
      .map((v) => ({
        proveedor_id: v.proveedor_id,
        proveedor_nombre: v.proveedor_nombre,
        numero_compras: v.compras.size,
        cantidad_total: v.cantidad,
        importe_total: v.importe,
      }))
      .sort((a, b) => a.proveedor_nombre.localeCompare(b.proveedor_nombre, 'es'));
  }, [purchaseRows]);

  const purchaseProviderChart = useMemo(() => {
    return [...purchaseByProviderRows].sort((a,b)=>toNum(b.importe_total)-toNum(a.importe_total)).slice(0, 8);
  }, [purchaseByProviderRows]);
  const purchaseProviderMax = Math.max(1, ...purchaseProviderChart.map((v) => toNum(v.importe_total)));



  const formatoMoneda = (monto: number) =>
    `Bs ${monto.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Análisis del negocio</p>
          <h1>Reportes</h1>
          <p>Indicadores y reportes para seguimiento comercial y operativo.</p>
        </div>
        <div className="admin-action-group">
          <button className="button-secondary" type="button" onClick={() => { void load(); void loadSalesReport(appliedSalesFilters); void loadPurchaseReport(appliedPurchaseFilters); }} disabled={loading || purchaseLoading || salesLoading}>
            {loading || salesLoading || purchaseLoading ? "Cargando..." : "Actualizar"}
          </button>
        </div>
      </div>

      {error && <p className="form-status" role="alert">{error}</p>}
      {loading && <p className="form-status">Cargando reportes...</p>}

      <div className="admin-stat-grid report-stat-grid">
        <article className="admin-stat-card">
          <span>Ventas del periodo</span>
          <strong>{formatoMoneda(salesSummary.importeTotal)}</strong>
          <small>Según filtros del reporte de ventas</small>
        </article>
        <article className="admin-stat-card">
          <span>Transacciones</span>
          <strong>{salesSummary.totalVentas}</strong>
          <small>Ventas (según filtros)</small>
        </article>
        <article className="admin-stat-card">
          <span>Ticket promedio</span>
          <strong>{formatoMoneda(salesSummary.ticketPromedio)}</strong>
          <small>Importe total / ventas</small>
        </article>
        <article className="admin-stat-card">
          <span>Pedidos pendientes</span>
          <strong>{pendingOrders.length}</strong>
          <small>vista_pedidos_pendientes</small>
        </article>
        <article className="admin-stat-card">
          <span>Lotes por vencer</span>
          <strong>{expiring.length}</strong>
          <small>vista_productos_por_vencer</small>
        </article>
        <article className="admin-stat-card">
          <span>Alertas de stock mínimo</span>
          <strong>{lowStock.length}</strong>
          <small>vista_alertas_stock_minimo</small>
        </article>
      </div>

      <section className="admin-card report-card">
        <div className="admin-card-heading">
          <div>
            <h2>Reporte de ventas</h2>
            <p>Ventas reales registradas en el sistema. Los filtros y totales se actualizan con los mismos datos del reporte/PDF.</p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
            <span className="sql-reference"><code>ventas / detalles_venta</code></span>
            <button type="button" className="button-secondary" onClick={() => void handleViewSalesPdf()} disabled={salesPdfLoading}>
              {salesPdfLoading ? "Cargando PDF..." : "Ver PDF"}
            </button>
            <button type="button" className="button-secondary" onClick={() => void handleDownloadSalesPdf()} disabled={salesPdfLoading}>
              Descargar PDF
            </button>
          </div>
        </div>

        <div className="admin-form-grid" style={{ marginBottom: "1rem" }}>
          <label>
            Fecha inicial
            <input type="date" value={salesFechaInicio} onChange={(e) => setSalesFechaInicio(e.target.value)} />
          </label>
          <label>
            Fecha final
            <input type="date" value={salesFechaFin} onChange={(e) => setSalesFechaFin(e.target.value)} />
          </label>
          <label>
            Medicamento
            <select value={salesProductoId} onChange={(e) => setSalesProductoId(e.target.value)}>
              <option value="">Todos</option>
              {products.map((pr) => (
                <option key={pr.id} value={pr.id}>{pr.codigo} - {pr.nombre}</option>
              ))}
            </select>
          </label>
          <label>
            Estado de venta
            <select value={salesEstado} onChange={(e) => setSalesEstado(e.target.value)}>
              <option value="">Todos</option>
              <option value="COMPLETADA">COMPLETADA</option>
              <option value="ANULADA">ANULADA</option>
              <option value="DEVUELTA">DEVUELTA</option>
            </select>
          </label>
        </div>

        <div className="admin-action-group" style={{ marginBottom: "1rem" }}>
          <button type="button" className="button-secondary" onClick={handleApplySalesFilters} disabled={salesLoading}>
            {salesLoading ? "Consultando..." : "Aplicar filtros"}
          </button>
          <button type="button" className="button-secondary" onClick={handleClearSalesFilters} disabled={salesLoading}>
            Ver todas las ventas
          </button>
        </div>

        {salesError && <p className="form-status" role="alert">{salesError}</p>}
        {salesPdfError && <p className="form-status" role="alert">{salesPdfError}</p>}

        <div className="admin-stat-grid" style={{ marginBottom: "1rem" }}>
          <article className="admin-stat-card">
            <span>Número total de ventas</span>
            <strong>{salesSummary.totalVentas}</strong>
            <small>Según filtros aplicados</small>
          </article>
          <article className="admin-stat-card">
            <span>Cantidad total de productos</span>
            <strong>{salesSummary.cantidadProductos}</strong>
            <small>Unidades vendidas</small>
          </article>
          <article className="admin-stat-card">
            <span>Importe total vendido</span>
            <strong>{formatoMoneda(salesSummary.importeTotal)}</strong>
            <small>Bs</small>
          </article>
          <article className="admin-stat-card">
            <span>Ticket promedio</span>
            <strong>{formatoMoneda(salesSummary.ticketPromedio)}</strong>
            <small>Importe total / ventas</small>
          </article>
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <div className="admin-card-heading" style={{ marginBottom: "0.75rem" }}>
            <div>
              <h3 style={{ margin: 0 }}>Evolución de ventas mensuales</h3>
              <p style={{ margin: 0 }}>Importe total vendido por mes (datos reales).</p>
            </div>
            <label className="report-period">
              Periodo
              <select value={salesChartMonths} onChange={(e) => setSalesChartMonths(Number(e.target.value) === 12 ? 12 : 6)}>
                <option value={6}>Últimos 6 meses</option>
                <option value={12}>Últimos 12 meses</option>
              </select>
            </label>
          </div>
          <div className="report-chart" role="img" aria-label="Ventas mensuales reales">
            {salesMonthlyChart.length === 0 ? (
              <p className="table-empty">No hay datos de ventas mensuales.</p>
            ) : salesMonthlyChart.map((venta) => {
              const total = toNum(venta.total_ventas);
              return (
                <div className="report-bar-group" key={`${venta.gestion}-${venta.mes}`} aria-label={`${monthLabel(toNum(venta.gestion), toNum(venta.mes))}: ${formatoMoneda(total)}`}>
                  <div className="report-bar-track">
                    <span className="report-bar" style={{ height: `${Math.max(4, (total / salesMonthlyMax) * 100)}%` }} />
                  </div>
                  <span>{MONTH_NAMES[Math.max(0, Math.min(11, toNum(venta.mes) - 1))]}</span>
                  <small style={{ fontSize: "0.72rem", color: "#6b7280" }}>{formatoMoneda(total)}</small>
                </div>
              );
            })}
          </div>
          <AdminTable
            rows={salesMonthlyChart.map((v) => ({ ...v, _label: monthLabel(toNum(v.gestion), toNum(v.mes)) }))}
            columns={[
              { label: "Mes", render: (venta: any) => venta._label },
              { label: "Ventas", render: (venta: any) => toNum(venta.cantidad_ventas) },
              { label: "Importe", render: (venta: any) => formatoMoneda(toNum(venta.total_ventas)) },
            ]}
            emptyMessage="No hay datos de ventas mensuales."
          />
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <h3 style={{ marginBottom: "0.5rem" }}>Detalle de ventas</h3>
          <AdminTable
            rows={salesRows}
            columns={[
              { label: "Fecha de venta", render: (r: SalesReportRow) => new Date(r.fecha_venta).toLocaleString("es-BO") },
              { label: "Venta", render: (r: SalesReportRow) => '#' + r.venta_id },
              { label: "Pedido", render: (r: SalesReportRow) => r.codigo_pedido || (r.pedido_id ? '#' + r.pedido_id : '-') },
              { label: "Cliente", render: (r: SalesReportRow) => r.cliente_nombre || '-' },
              { label: "Productos vendidos", render: (r: SalesReportRow) => r.productos || '-' },
              { label: "Cantidad", render: (r: SalesReportRow) => toNum(r.cantidad_productos) },
              { label: "Total", render: (r: SalesReportRow) => formatoMoneda(toNum(r.total)) },
              { label: "Estado", render: (r: SalesReportRow) => r.estado },
            ]}
            emptyMessage="No hay ventas registradas para los filtros seleccionados."
          />
        </div>

        <div style={{ marginBottom: "0.5rem" }}>
          <h3 style={{ marginBottom: "0.5rem" }}>Medicamentos vendidos</h3>
          <AdminTable
            rows={salesProducts}
            columns={[
              { label: "Código", render: (r: SalesProductReportRow) => r.codigo },
              { label: "Medicamento", render: (r: SalesProductReportRow) => r.nombre },
              { label: "Cantidad total vendida", render: (r: SalesProductReportRow) => toNum(r.cantidad_vendida) },
              { label: "N° de ventas", render: (r: SalesProductReportRow) => toNum(r.numero_ventas) },
              { label: "Importe total generado", render: (r: SalesProductReportRow) => formatoMoneda(toNum(r.importe_total)) },
            ]}
            emptyMessage="No hay medicamentos vendidos para los filtros seleccionados."
          />
        </div>

        {salesPdfPreviewOpen && salesPdfPreviewUrl && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Vista previa PDF de ventas"
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
            onClick={(e) => { if (e.target === e.currentTarget) closeSalesPdfPreview(); }}
          >
            <div className="surface-card" style={{ width: 'min(1200px, 96vw)', height: '92vh', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'center', padding: '0.75rem 1rem', borderBottom: '1px solid #e5e7eb', flexWrap: 'wrap' }}>
                <div>
                  <strong>Vista previa PDF — Reporte de ventas</strong>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: '#6b7280' }}>Usa los controles del visor para ampliar, reducir y navegar páginas.</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button type="button" className="button-secondary" onClick={() => void handleDownloadSalesPdf()} disabled={salesPdfLoading}>Descargar PDF</button>
                  <button type="button" className="button-secondary" onClick={closeSalesPdfPreview}>Cerrar</button>
                </div>
              </div>
              <div style={{ flex: 1, minHeight: 0, background: '#f3f4f6' }}>
                <iframe title="Vista previa PDF de ventas" src={salesPdfPreviewUrl} style={{ width: '100%', height: '100%', border: 'none', background: '#fff' }} />
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="admin-card report-card">
        <div className="admin-card-heading">
          <div>
            <h2>Compras de medicamentos por proveedor</h2>
            <p>Compras reales registradas (proveedor, producto, lote y costos). Se actualiza automáticamente al registrar nuevas compras.</p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
            <span className="sql-reference"><code>compras / detalles_compra / lotes_inventario</code></span>
            <button type="button" className="button-secondary" onClick={() => void handleViewPurchasePdf()} disabled={purchasePdfLoading}>
              {purchasePdfLoading ? "Cargando PDF..." : "Ver PDF"}
            </button>
            <button type="button" className="button-secondary" onClick={() => void handleDownloadPurchasePdf()} disabled={purchasePdfLoading}>
              Descargar PDF
            </button>
          </div>
        </div>

        <div className="admin-form-grid" style={{ marginBottom: "1rem" }}>
          <label>
            Proveedor
            <select value={purchaseProveedorId} onChange={(e) => setPurchaseProveedorId(e.target.value)}>
              <option value="">Todos</option>
              {suppliers.map((sup) => (
                <option key={sup.id} value={sup.id}>{sup.nombre}</option>
              ))}
            </select>
          </label>
          <label>
            Medicamento
            <select value={purchaseProductoId} onChange={(e) => setPurchaseProductoId(e.target.value)}>
              <option value="">Todos</option>
              {products.map((pr) => (
                <option key={pr.id} value={pr.id}>{pr.codigo} - {pr.nombre}</option>
              ))}
            </select>
          </label>
          <label>
            Fecha inicial
            <input type="date" value={purchaseFechaInicio} onChange={(e) => setPurchaseFechaInicio(e.target.value)} />
          </label>
          <label>
            Fecha final
            <input type="date" value={purchaseFechaFin} onChange={(e) => setPurchaseFechaFin(e.target.value)} />
          </label>
        </div>

        <div className="admin-action-group" style={{ marginBottom: "1rem" }}>
          <button type="button" className="button-secondary" onClick={handleApplyPurchaseFilters} disabled={purchaseLoading}>
            {purchaseLoading ? "Consultando..." : "Aplicar filtros"}
          </button>
          <button type="button" className="button-secondary" onClick={handleClearPurchaseFilters} disabled={purchaseLoading}>
            Ver todas las compras
          </button>
        </div>

        {purchaseError && <p className="form-status" role="alert">{purchaseError}</p>}
        {purchasePdfError && <p className="form-status" role="alert">{purchasePdfError}</p>}

        <div className="admin-stat-grid" style={{ marginBottom: "1rem" }}>
          <article className="admin-stat-card">
            <span>Compras</span>
            <strong>{purchaseTotals.compras}</strong>
            <small>Compras registradas (según filtro)</small>
          </article>
          <article className="admin-stat-card">
            <span>Cantidad total</span>
            <strong>{purchaseTotals.cantidad}</strong>
            <small>Unidades compradas</small>
          </article>
          <article className="admin-stat-card">
            <span>Monto total</span>
            <strong>{formatoMoneda(purchaseTotals.monto)}</strong>
            <small>Suma de subtotales</small>
          </article>
        </div>

        <div className="report-grid" style={{ marginBottom: "1rem" }}>
          <div className="admin-card" style={{ padding: "1rem" }}>
            <div className="admin-card-heading">
              <div>
                <h3 style={{ margin: 0 }}>Compras por proveedor</h3>
                <p style={{ margin: 0 }}>Importe total comprado (según filtros).</p>
              </div>
            </div>
            <div className="report-chart" role="img" aria-label="Compras por proveedor">
              {purchaseProviderChart.length === 0 ? <p className="table-empty">Sin datos.</p> : purchaseProviderChart.map((r) => (
                <div className="report-bar-group" key={r.proveedor_id} aria-label={`${r.proveedor_nombre}: ${formatoMoneda(toNum(r.importe_total))}`}>
                  <div className="report-bar-track">
                    <span className="report-bar" style={{ height: `${Math.max(4, (toNum(r.importe_total) / purchaseProviderMax) * 100)}%` }} />
                  </div>
                  <span style={{ fontSize: "0.72rem" }}>{r.proveedor_nombre.length > 12 ? r.proveedor_nombre.slice(0, 12) + "…" : r.proveedor_nombre}</span>
                  <small style={{ fontSize: "0.7rem", color: "#6b7280" }}>{formatoMoneda(toNum(r.importe_total))}</small>
                </div>
              ))}
            </div>
          </div>

          <div className="admin-card" style={{ padding: "1rem" }}>
            <div className="admin-card-heading">
              <div>
                <h3 style={{ margin: 0 }}>Compras por mes</h3>
                <p style={{ margin: 0 }}>Cantidad de compras e importe total comprado.</p>
              </div>
            </div>
            <div className="report-chart" role="img" aria-label="Compras por mes">
              {purchaseByMonthChart.length === 0 ? <p className="table-empty">Sin datos.</p> : purchaseByMonthChart.map((r) => (
                <div className="report-bar-group" key={r.label} aria-label={`${r.label}: ${r.compras} compras, ${formatoMoneda(r.importe)}`}>
                  <div className="report-bar-track" style={{ display: "flex", gap: "2px", alignItems: "flex-end" }}>
                    <span className="report-bar" style={{ height: `${Math.max(4, (r.importe / purchaseMonthMaxImporte) * 100)}%`, flex: 1 }} title={`Importe: ${formatoMoneda(r.importe)}`} />
                    <span className="report-bar" style={{ height: `${Math.max(4, (r.compras / purchaseMonthMaxCompras) * 100)}%`, flex: 1, opacity: 0.45 }} title={`Compras: ${r.compras}`} />
                  </div>
                  <span style={{ fontSize: "0.72rem" }}>{r.label.split(" ")[0]}</span>
                  <small style={{ fontSize: "0.68rem", color: "#6b7280" }}>{r.compras} c. / {formatoMoneda(r.importe)}</small>
                </div>
              ))}
            </div>
            <p style={{ margin: "0.25rem 0 0", fontSize: "0.75rem", color: "#6b7280" }}>Barra oscura: importe. Barra clara: cantidad de compras.</p>
          </div>

          <div className="admin-card" style={{ padding: "1rem" }}>
            <div className="admin-card-heading">
              <div>
                <h3 style={{ margin: 0 }}>Medicamentos comprados</h3>
                <p style={{ margin: 0 }}>Cantidad total comprada (top 8).</p>
              </div>
            </div>
            <div className="report-chart" role="img" aria-label="Medicamentos comprados">
              {purchaseMedicinesChart.length === 0 ? <p className="table-empty">Sin datos.</p> : purchaseMedicinesChart.map((r) => (
                <div className="report-bar-group" key={r.nombre} aria-label={`${r.nombre}: ${r.cantidad}`}>
                  <div className="report-bar-track">
                    <span className="report-bar" style={{ height: `${Math.max(4, (r.cantidad / purchaseMedicineMax) * 100)}%` }} />
                  </div>
                  <span style={{ fontSize: "0.72rem" }}>{r.nombre.length > 12 ? r.nombre.slice(0, 12) + "…" : r.nombre}</span>
                  <small style={{ fontSize: "0.7rem", color: "#6b7280" }}>{r.cantidad} und.</small>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <h3 style={{ marginBottom: "0.5rem" }}>Detalle de compras</h3>
          <AdminTable
            rows={purchaseRows}
            columns={[
              { label: "Fecha compra", render: (r: PurchaseBySupplierRow) => new Date(r.fecha_compra).toLocaleDateString("es-BO") },
              { label: "Proveedor", render: (r: PurchaseBySupplierRow) => r.proveedor_nombre },
              { label: "Medicamento", render: (r: PurchaseBySupplierRow) => `${r.producto_codigo} - ${r.producto_nombre}` },
              { label: "Lote", render: (r: PurchaseBySupplierRow) => r.numero_lote || "-" },
              { label: "Cantidad", render: (r: PurchaseBySupplierRow) => toNum(r.cantidad) },
              { label: "Costo unit.", render: (r: PurchaseBySupplierRow) => formatoMoneda(toNum(r.costo_unitario)) },
              { label: "Subtotal", render: (r: PurchaseBySupplierRow) => formatoMoneda(toNum(r.detalle_subtotal)) },
              { label: "Total compra", render: (r: PurchaseBySupplierRow) => formatoMoneda(toNum(r.compra_total)) },
            ]}
            emptyMessage="No hay compras registradas para los filtros seleccionados."
          />
        </div>

        <div style={{ marginBottom: "0.5rem" }}>
          <h3 style={{ marginBottom: "0.5rem" }}>Resumen por proveedor</h3>
          <AdminTable
            rows={purchaseByProviderRows}
            columns={[
              { label: "Proveedor", render: (r: any) => r.proveedor_nombre },
              { label: "N° compras", render: (r: any) => r.numero_compras },
              { label: "Cantidad total", render: (r: any) => r.cantidad_total },
              { label: "Importe total", render: (r: any) => formatoMoneda(toNum(r.importe_total)) },
            ]}
            emptyMessage="No hay datos para resumir."
          />
        </div>

        {purchasePdfPreviewOpen && purchasePdfPreviewUrl && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Vista previa PDF de compras por proveedor"
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}
            onClick={(e) => { if (e.target === e.currentTarget) closePurchasePdfPreview(); }}
          >
            <div className="surface-card" style={{ width: "min(1200px, 96vw)", height: "92vh", background: "#fff", display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem", alignItems: "center", padding: "0.75rem 1rem", borderBottom: "1px solid #e5e7eb", flexWrap: "wrap" }}>
                <div>
                  <strong>Vista previa PDF — Compras por proveedor</strong>
                  <p style={{ margin: 0, fontSize: "0.9rem", color: "#6b7280" }}>Usa los controles del visor para ampliar, reducir y navegar páginas.</p>
                </div>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <button type="button" className="button-secondary" onClick={() => void handleDownloadPurchasePdf()} disabled={purchasePdfLoading}>Descargar PDF</button>
                  <button type="button" className="button-secondary" onClick={closePurchasePdfPreview}>Cerrar</button>
                </div>
              </div>
              <div style={{ flex: 1, minHeight: 0, background: "#f3f4f6" }}>
                <iframe title="Vista previa PDF compras por proveedor" src={purchasePdfPreviewUrl} style={{ width: "100%", height: "100%", border: "none", background: "#fff" }} />
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="report-grid">
        <section className="admin-card">
          <div className="admin-card-heading">
            <div>
              <h2>Productos más vendidos</h2>
              <p>Unidades e importe vendido.</p>
            </div>
            <span className="sql-reference"><code>vista_productos_mas_vendidos</code></span>
          </div>
          <AdminTable
            rows={topProducts}
            columns={[
              { label: "Producto", render: (row: TopProductRow) => `${row.codigo} - ${row.producto}` },
              { label: "Unidades", render: (row: TopProductRow) => toNum(row.unidades_vendidas) },
              { label: "Importe", render: (row: TopProductRow) => formatoMoneda(toNum(row.importe_vendido)) },
            ]}
            emptyMessage="No hay datos de productos vendidos."
          />
        </section>

        <section className="admin-card">
          <div className="admin-card-heading">
            <div>
              <h2>Alertas de inventario</h2>
              <p>Existencias disponibles iguales o menores al mínimo.</p>
            </div>
            <span className="sql-reference"><code>vista_alertas_stock_minimo</code></span>
          </div>
          <AdminTable
            rows={lowStock}
            columns={[
              { label: "Producto", render: (row: LowStockRow) => `${row.codigo} - ${row.producto}` },
              { label: "Sucursal", render: (row: LowStockRow) => row.sucursal },
              { label: "Disponible / mínimo", render: (row: LowStockRow) => `${toNum(row.stock_disponible)} / ${toNum(row.stock_minimo)}` },
            ]}
            emptyMessage="No hay alertas de stock mínimo."
          />
        </section>

        <section className="admin-card">
          <div className="admin-card-heading">
            <div>
              <h2>Productos por vencer</h2>
              <p>Lotes disponibles próximos a vencer.</p>
            </div>
            <span className="sql-reference"><code>vista_productos_por_vencer</code></span>
          </div>
          <AdminTable
            rows={expiring}
            columns={[
              { label: "Producto", render: (row: ExpiringProductRow) => `${row.codigo} - ${row.producto}` },
              { label: "Lote", render: (row: ExpiringProductRow) => row.numero_lote },
              { label: "Sucursal", render: (row: ExpiringProductRow) => row.sucursal },
              { label: "Vence", render: (row: ExpiringProductRow) => String(row.fecha_vencimiento).slice(0, 10) },
              { label: "Días", render: (row: ExpiringProductRow) => row.dias_para_vencer },
              { label: "Unidades", render: (row: ExpiringProductRow) => row.cantidad_actual },
            ]}
            emptyMessage="No hay productos por vencer."
          />
        </section>

        <section className="admin-card">
          <div className="admin-card-heading">
            <div>
              <h2>Pedidos pendientes</h2>
              <p>Seguimiento de pedidos en curso.</p>
            </div>
            <span className="sql-reference"><code>vista_pedidos_pendientes</code></span>
          </div>
          <AdminTable
            rows={pendingOrders}
            columns={[
              { label: "Pedido", render: (row: PendingOrderRow) => row.codigo_pedido || `#${row.id}` },
              { label: "Cliente", render: (row: PendingOrderRow) => row.cliente || row.ci || "-" },
              { label: "Estado", render: (row: PendingOrderRow) => row.estado },
              { label: "Entrega", render: (row: PendingOrderRow) => row.tipo_entrega },
              { label: "Total", render: (row: PendingOrderRow) => formatoMoneda(toNum(row.total)) },
            ]}
            emptyMessage="No hay pedidos pendientes."
          />
        </section>

        <section className="admin-card">
          <div className="admin-card-heading">
            <div>
              <h2>Pagos pendientes</h2>
              <p>Pagos reales pendientes de confirmación.</p>
            </div>
            <span className="sql-reference"><code>vista_pagos_pendientes</code></span>
          </div>
          <AdminTable
            rows={pendingPayments}
            columns={[
              { label: "Pago", render: (row: PendingPaymentRow) => row.pago_id },
              { label: "Pedido", render: (row: PendingPaymentRow) => row.pedido_id ?? "-" },
              { label: "Venta", render: (row: PendingPaymentRow) => row.venta_id ?? "-" },
              { label: "Método", render: (row: PendingPaymentRow) => row.metodo },
              { label: "Monto", render: (row: PendingPaymentRow) => formatoMoneda(toNum(row.monto)) },
            ]}
            emptyMessage="No hay pagos pendientes."
          />
        </section>

        <section className="admin-card">
          <div className="admin-card-heading">
            <div>
              <h2>Pagos por método</h2>
              <p>Cantidad e importe de pagos registrados (agrupado por método/estado).</p>
            </div>
            <span className="sql-reference"><code>vista_pagos_por_metodo</code></span>
          </div>
          <AdminTable
            rows={paymentsByMethod}
            columns={[
              { label: "Método", render: (row: PaymentByMethodRow) => row.metodo },
              { label: "Estado", render: (row: PaymentByMethodRow) => row.estado },
              { label: "Pagos", render: (row: PaymentByMethodRow) => toNum(row.cantidad_pagos) },
              { label: "Importe", render: (row: PaymentByMethodRow) => formatoMoneda(toNum(row.monto_total)) },
            ]}
            emptyMessage="No hay datos de pagos por método."
          />
        </section>

        <section className="admin-card">
          <div className="admin-card-heading">
            <div>
              <h2>Clientes frecuentes</h2>
              <p>Compras e importe acumulado por cliente.</p>
            </div>
            <span className="sql-reference"><code>vista_clientes_frecuentes</code></span>
          </div>
          <AdminTable
            rows={frequentCustomers}
            columns={[
              { label: "Cliente", render: (row: FrequentCustomerRow) => row.nombre_completo || row.ci || `#${row.cliente_id}` },
              { label: "Compras", render: (row: FrequentCustomerRow) => toNum(row.compras_realizadas) },
              { label: "Total", render: (row: FrequentCustomerRow) => formatoMoneda(toNum(row.total_comprado)) },
            ]}
            emptyMessage="No hay datos de clientes frecuentes."
          />
        </section>
      </div>

      <div className="report-links">
        <Link to="/admin/inventario">Gestionar inventario</Link>
        <Link to="/admin/pedidos">Revisar pedidos</Link>
        <Link to="/admin/ventas">Consultar ventas</Link>
      </div>
      <p className="report-source">
        Consulta reportes por período y exporta el PDF de ventas mensuales cuando lo necesites.
      </p>
    </div>
  );
}
