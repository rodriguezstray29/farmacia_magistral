import { useCallback, useEffect, useState } from "react";
import AdminTable from "../../components/AdminTable";
import { fetchBranches, fetchInventoryStats, type Branch, type InventoryStats } from "../../api/inventory";

function BarList({ rows, labelKey, valueKey, max }: { rows: any[]; labelKey: string; valueKey: string; max: number }) {
  if (rows.length === 0) return <p>No hay datos para mostrar.</p>;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {rows.map((r, idx) => {
        const value = Number(r[valueKey] ?? 0);
        const pct = max > 0 ? Math.max(2, (value / max) * 100) : 0;
        return (
          <div key={idx}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 2 }}>
              <span>{String(r[labelKey])}</span>
              <strong>{value}</strong>
            </div>
            <div style={{ background: "#e5e7eb", borderRadius: 999, height: 10, overflow: "hidden" }}>
              <div style={{ width: `${pct}%`, background: "#0f766e", height: "100%" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AdminInventarioStatsPage() {
  const [sucursales, setSucursales] = useState<Branch[]>([]);
  const [sucursalId, setSucursalId] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      try { setSucursales(await fetchBranches()); } catch { /* opcional */ }
    })();
  }, []);

  const cargar = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const data = await fetchInventoryStats({
        sucursalId: sucursalId ? Number(sucursalId) : undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
      });
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar las estadísticas de inventario.");
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, [sucursalId, desde, hasta]);

  useEffect(() => { void cargar(); }, [cargar]);

  const k = stats?.kpis;
  const maxCat = Math.max(0, ...(stats?.inventario_por_categoria ?? []).map((r) => Number(r.unidades_disponibles ?? 0)));
  const maxMov = Math.max(0, ...(stats?.movimientos_por_tipo ?? []).map((r) => Number(r.cantidad ?? 0)));

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Estadísticas de inventario</h1>
          <p>Resumen visual de existencias, movimientos y compras para apoyar el control del inventario.</p>
        </div>
      </div>

      <section className="admin-card" style={{ marginBottom: "1rem" }}>
        <div className="admin-form-grid">
          <label>Sucursal
            <select value={sucursalId} onChange={(e) => setSucursalId(e.target.value)}>
              <option value="">Todas</option>
              {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
            </select>
          </label>
          <label>Desde<input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
          <label>Hasta<input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
        </div>
        <div className="admin-action-group" style={{ marginTop: "1rem" }}>
          <button className="button-primary" type="button" onClick={() => void cargar()} disabled={loading}>{loading ? "Cargando..." : "Actualizar estadísticas"}</button>
        </div>
        {error && <p className="form-status" role="alert">{error}</p>}
      </section>

      {!stats && !loading && !error && <p className="form-status">Sin datos cargados.</p>}
      {stats && (
        <>
          <section className="admin-card" style={{ marginBottom: "1rem" }}>
            <h2>KPIs</h2>
            <div className="admin-form-grid">
              <div className="admin-card" style={{ padding: "1rem" }}><p>Total productos activos</p><h3>{k?.productos_activos ?? 0}</h3></div>
              <div className="admin-card" style={{ padding: "1rem" }}><p>Unidades disponibles</p><h3>{k?.unidades_disponibles ?? 0}</h3></div>
              <div className="admin-card" style={{ padding: "1rem" }}><p>Total unidades (todos los lotes)</p><h3>{k?.total_unidades ?? 0}</h3></div>
              <div className="admin-card" style={{ padding: "1rem" }}><p>Productos agotados</p><h3>{k?.productos_agotados ?? 0}</h3></div>
              <div className="admin-card" style={{ padding: "1rem" }}><p>Productos con stock bajo</p><h3>{k?.productos_stock_bajo ?? 0}</h3></div>
              <div className="admin-card" style={{ padding: "1rem" }}><p>Lotes por vencer (30 días)</p><h3>{k?.lotes_por_vencer_30_dias ?? 0}</h3></div>
              <div className="admin-card" style={{ padding: "1rem" }}><p>Lotes vencidos</p><h3>{k?.lotes_vencidos ?? 0}</h3></div>
              <div className="admin-card" style={{ padding: "1rem" }}><p>Valor inventario (Bs)</p><h3>{Number(k?.valor_inventario ?? 0).toFixed(2)}</h3></div>
              <div className="admin-card" style={{ padding: "1rem" }}><p>Compras (periodo)</p><h3>{k?.compras_periodo ?? 0}</h3><small>Bs {Number(k?.monto_compras_periodo ?? 0).toFixed(2)}</small></div>
            </div>
            <p style={{ marginTop: "0.75rem", fontSize: 13, color: "#6b7280" }}>
              {stats.notas?.join(" ")}
            </p>
          </section>

          <section className="admin-card" style={{ marginBottom: "1rem" }}>
            <h2>Distribución por categoría (unidades disponibles)</h2>
            <BarList rows={stats.inventario_por_categoria} labelKey="categoria" valueKey="unidades_disponibles" max={maxCat} />
          </section>

          <section className="admin-card" style={{ marginBottom: "1rem" }}>
            <h2>Movimientos por tipo (periodo)</h2>
            <BarList rows={stats.movimientos_por_tipo} labelKey="tipo" valueKey="cantidad" max={maxMov} />
            <div style={{ marginTop: "1rem" }}>
              <AdminTable
                rows={stats.movimientos_por_tipo}
                columns={[
                  { label: "Tipo", render: (r: any) => r.tipo },
                  { label: "Cantidad total", render: (r: any) => r.cantidad },
                  { label: "Registros", render: (r: any) => r.registros },
                ]}
                emptyMessage="No hay movimientos en el periodo/filtro."
              />
            </div>
          </section>

          <section className="admin-card" style={{ marginBottom: "1rem" }}>
            <h2>Productos con mayor existencia</h2>
            <AdminTable
              rows={stats.productos_mayor_existencia}
              columns={[
                { label: "Producto", render: (r: any) => `${r.codigo} - ${r.producto}` },
                { label: "Sucursal", render: (r: any) => r.sucursal },
                { label: "Stock disponible", render: (r: any) => r.stock_disponible },
              ]}
              emptyMessage="No hay datos de existencias."
            />
          </section>

          <section className="admin-card" style={{ marginBottom: "1rem" }}>
            <h2>Productos con menor existencia (con stock &gt; 0)</h2>
            <AdminTable
              rows={stats.productos_menor_existencia}
              columns={[
                { label: "Producto", render: (r: any) => `${r.codigo} - ${r.producto}` },
                { label: "Sucursal", render: (r: any) => r.sucursal },
                { label: "Stock disponible", render: (r: any) => r.stock_disponible },
              ]}
              emptyMessage="No hay productos con stock mayor a 0 (o no hay datos)."
            />
          </section>

          <section className="admin-card" style={{ marginBottom: "1rem" }}>
            <h2>Detalle de stock bajo</h2>
            <AdminTable
              rows={stats.alertas_stock_bajo}
              columns={[
                { label: "Producto", render: (r: any) => `${r.codigo} - ${r.producto}` },
                { label: "Sucursal", render: (r: any) => r.sucursal },
                { label: "Disponible", render: (r: any) => Number(r.stock_disponible) },
                { label: "Mínimo", render: (r: any) => Number(r.stock_minimo) },
              ]}
              emptyMessage="No hay productos con stock bajo."
            />
          </section>

          <section className="admin-card">
            <h2>Productos agotados</h2>
            <AdminTable
              rows={stats.productos_agotados_detalle}
              columns={[
                { label: "Producto", render: (r: any) => `${r.codigo} - ${r.producto}` },
                { label: "Sucursal", render: (r: any) => r.sucursal },
                { label: "Stock disponible", render: (r: any) => Number(r.stock_disponible) },
              ]}
              emptyMessage="No hay productos agotados para el filtro."
            />
          </section>
        </>
      )}
    </div>
  );
}

