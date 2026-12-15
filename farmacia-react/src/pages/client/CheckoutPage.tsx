import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../components/useCart";
import { useDemoAuth } from "../../components/useDemoAuth";
import { buildWhatsAppUrl } from "../../config/whatsapp";
import { createMyAddress, createOrder, fetchDeliveryZones, fetchMyAddresses, type CustomerAddress, type DeliveryZone, type Order } from "../../api/orders";

// Muestra el formulario para finalizar un pedido.
export function CheckoutPage() {
  const navigate = useNavigate();
  const { items, subtotal, refresh, isServerCart, getPrincipalBranchId } = useCart();
  const { clientUser } = useDemoAuth();
  const isCustomer = !!clientUser && clientUser.type === "customer";

  const [tipoEntrega, setTipoEntrega] = useState<"DELIVERY" | "RETIRO_SUCURSAL">("RETIRO_SUCURSAL");
  const [sucursalId, setSucursalId] = useState<number | null>(null);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [newAddress, setNewAddress] = useState({ direccion: "", referencia: "", zona_delivery_id: "", alias: "", ciudad: "La Paz" });
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [entregaNombre, setEntregaNombre] = useState("");
  const [entregaTelefono, setEntregaTelefono] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [createdWhatsappUrl, setCreatedWhatsappUrl] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      setError("");
      try {
        const branchId = getPrincipalBranchId ? await getPrincipalBranchId() : null;
        if (active) setSucursalId(branchId ?? null);

        if (isCustomer) {
          const [z, a] = await Promise.all([
            fetchDeliveryZones(branchId ?? undefined).catch(() => []),
            fetchMyAddresses().catch(() => []),
          ]);
          if (!active) return;
          setZones(Array.isArray(z) ? z : []);
          const addr = Array.isArray(a) ? a : [];
          setAddresses(addr);
          const preferred = addr.find((x) => Boolean(x.es_principal) && x.zona_delivery_id) ?? addr.find((x) => x.zona_delivery_id) ?? addr[0];
          if (preferred) setSelectedAddressId(String(preferred.id));
          if (addr.length === 0) setUseNewAddress(true);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "No se pudo cargar el checkout.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [getPrincipalBranchId, isCustomer]);

  const selectedAddress = useMemo(() => addresses.find((a) => String(a.id) === selectedAddressId) ?? null, [addresses, selectedAddressId]);

  async function confirmar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError("");
    setMensaje("");

    if (!isCustomer) {
      setError("Debes iniciar sesión como cliente para crear un pedido.");
      return;
    }
    if (!isServerCart) {
      setError("Tu carrito no está sincronizado con el servidor. Inicia sesión como cliente e inténtalo nuevamente.");
      return;
    }
    if (items.length === 0) {
      setError("Tu carrito está vacío.");
      return;
    }
    if (!sucursalId) {
      setError("No se encontró la sucursal principal para el pedido.");
      return;
    }

    const payload: any = {
      sucursal_id: sucursalId,
      tipo_entrega: tipoEntrega,
      observaciones: observaciones.trim() || undefined,
      entrega_nombre: entregaNombre.trim() || undefined,
      entrega_telefono: entregaTelefono.trim() || undefined,
    };

    if (tipoEntrega === "RETIRO_SUCURSAL") {
      payload.momento_pago = "AL_RETIRAR";
    } else {
      payload.momento_pago = "AL_RECIBIR";

      let direccionId: number | null = null;
      let zonaId: number | null = null;
      let direccionTexto = "";
      let referenciaTexto = "";

      if (useNewAddress) {
        const direccion = newAddress.direccion.trim();
        const zonaIdNum = Number(newAddress.zona_delivery_id);
        if (!direccion) { setError("La dirección de entrega es obligatoria."); return; }
        if (!Number.isInteger(zonaIdNum) || zonaIdNum < 1) { setError("Selecciona una zona de delivery."); return; }
        setSubmitting(true);
        try {
          const created = await createMyAddress({
            direccion,
            referencia: newAddress.referencia.trim() || undefined,
            zona_delivery_id: zonaIdNum,
            alias: newAddress.alias.trim() || undefined,
            ciudad: newAddress.ciudad.trim() || "La Paz",
          });
          direccionId = Number(created.id);
          zonaId = zonaIdNum;
          direccionTexto = direccion;
          referenciaTexto = newAddress.referencia.trim();
          setAddresses((prev) => [created, ...prev]);
          setSelectedAddressId(String(created.id));
          setUseNewAddress(false);
        } catch (err) {
          setError(err instanceof Error ? err.message : "No se pudo guardar la dirección.");
          setSubmitting(false);
          return;
        }
      } else {
        if (!selectedAddress) { setError("Selecciona una dirección de entrega."); return; }
        direccionId = Number(selectedAddress.id);
        zonaId = selectedAddress.zona_delivery_id ? Number(selectedAddress.zona_delivery_id) : null;
        direccionTexto = selectedAddress.direccion;
        referenciaTexto = selectedAddress.referencia ?? "";
        if (!zonaId) { setError("La dirección seleccionada no tiene zona de delivery. Selecciona otra o registra una nueva."); setSubmitting(false); return; }
      }

      payload.direccion_id = direccionId;
      payload.zona_delivery_id = zonaId;
      payload.entrega_direccion = direccionTexto;
      payload.entrega_referencia = referenciaTexto || undefined;
    }

    setSubmitting(true);
    try {
      const orderItemsSnapshot = items.map(({ producto, cantidad }) => ({ nombre: producto.nombre, cantidad }));
      const deliveryAddress = tipoEntrega === "DELIVERY" ? (payload.entrega_direccion || "") : "";
      const order = await createOrder(payload);
      const whatsappUrl = tipoEntrega === "DELIVERY"
        ? buildWhatsAppUrl([
            "Hola Farmacia Magistral, quiero coordinar mi delivery.",
            `Pedido: ${order.codigo_pedido}`,
            `Cliente: ${(entregaNombre || clientUser?.username || "Cliente").trim()}`,
            "Productos:",
            ...orderItemsSnapshot.map((it) => `- ${it.nombre} x${it.cantidad}`),
            `Total productos: Bs ${Number(order.total ?? subtotal).toFixed(2)}`,
            `Dirección de entrega: ${deliveryAddress || order.entrega_direccion || "-"}`,
            order.entrega_referencia ? `Referencia: ${order.entrega_referencia}` : null,
            "Quedo atento para coordinar el delivery y el costo por WhatsApp.",
          ].filter(Boolean).join("\n"))
        : "";
      await refresh?.();
      setCreatedOrder(order);
      setCreatedWhatsappUrl(whatsappUrl);
      setMensaje(`Pedido ${order.codigo_pedido} creado correctamente.`);
      if (tipoEntrega !== "DELIVERY") {
        navigate(`/pedidos/${order.codigo_pedido}`, { replace: true });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No se pudo crear el pedido.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  if (!isCustomer) {
    return (
      <main className="container standard-page">
        <h1>Finalizar pedido</h1>
        <section className="empty-panel">
          <p>Debes iniciar sesión como cliente para crear un pedido.</p>
          <Link className="button-primary" to="/login">Iniciar sesión</Link>
        </section>
      </main>
    );
  }

  if (items.length === 0 && !loading) {
    return (
      <main className="container standard-page">
        <h1>Finalizar pedido</h1>
        <section className="empty-panel">
          <p>Agrega productos antes de continuar.</p>
          <Link className="button-primary" to="/catalogo">Volver al catálogo</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="container standard-page">
      <div className="page-heading"><p className="eyebrow">Tu compra</p><h1>Entrega y confirmación</h1></div>
      {error && <p className="form-status" role="alert">{error}</p>}
      {mensaje && <p className="form-status" role="status">{mensaje}</p>}
      {createdOrder && createdOrder.tipo_entrega === "DELIVERY" && (
        <section className="surface-card" style={{ marginBottom: "1rem" }}>
          <h2>Coordina tu delivery por WhatsApp</h2>
          <p>El delivery se coordina externamente por WhatsApp. El costo de delivery se acuerda por WhatsApp.</p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.75rem" }}>
            <a
              className="button-primary"
              href={createdWhatsappUrl || buildWhatsAppUrl("Hola Farmacia Magistral, quiero coordinar mi delivery.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              Coordinar por WhatsApp
            </a>
            <Link className="button-secondary" to={`/pedidos/${createdOrder.codigo_pedido}`}>Ver detalle del pedido</Link>
          </div>
        </section>
      )}
      {loading ? <p>Cargando checkout...</p> : createdOrder?.tipo_entrega === "DELIVERY" ? null : (
        <div className="checkout-grid">
          <form className="surface-card data-form" onSubmit={confirmar}>
            <h2>Tipo de entrega</h2>
            <label>
              Entrega
              <select value={tipoEntrega} onChange={(e) => setTipoEntrega(e.target.value as "DELIVERY" | "RETIRO_SUCURSAL")}>
                <option value="RETIRO_SUCURSAL">Retiro en la farmacia</option>
                <option value="DELIVERY">Delivery</option>
              </select>
            </label>

            {tipoEntrega === "DELIVERY" ? (
              <>
                <h3>Datos de delivery</h3>
                {addresses.length > 0 && (
                  <label className="admin-checkbox-field">
                    <input type="checkbox" checked={useNewAddress} onChange={(e) => setUseNewAddress(e.target.checked)} />
                    Usar una nueva dirección
                  </label>
                )}

                {!useNewAddress && addresses.length > 0 ? (
                  <label>
                    Dirección guardada *
                    <select value={selectedAddressId} onChange={(e) => setSelectedAddressId(e.target.value)} required>
                      <option value="">Selecciona una dirección</option>
                      {addresses.map((a) => (
                        <option key={a.id} value={a.id}>
                          {(a.alias ? `${a.alias}: ` : "") + a.direccion + (a.zona_nombre ? ` (${a.zona_nombre})` : "")}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <>
                    <label>Dirección *<input value={newAddress.direccion} onChange={(e) => setNewAddress((s) => ({ ...s, direccion: e.target.value }))} required maxLength={255} /></label>
                    <label>Referencia<input value={newAddress.referencia} onChange={(e) => setNewAddress((s) => ({ ...s, referencia: e.target.value }))} maxLength={255} /></label>
                    <label>Zona de delivery *
                      <select value={newAddress.zona_delivery_id} onChange={(e) => setNewAddress((s) => ({ ...s, zona_delivery_id: e.target.value }))} required>
                        <option value="">Selecciona zona</option>
                        {zones.map((z) => (
                          <option key={z.id} value={z.id}>{z.nombre}{z.costo_delivery != null ? ` (Bs ${Number(z.costo_delivery).toFixed(2)})` : ""}</option>
                        ))}
                      </select>
                    </label>
                    <label>Alias (opcional)<input value={newAddress.alias} onChange={(e) => setNewAddress((s) => ({ ...s, alias: e.target.value }))} maxLength={60} /></label>
                    <label>Ciudad<input value={newAddress.ciudad} onChange={(e) => setNewAddress((s) => ({ ...s, ciudad: e.target.value }))} maxLength={100} /></label>
                  </>
                )}
                <p className="form-status" role="status">Pago para delivery: efectivo al recibir (se registra cuando se cobre).</p>
              </>
            ) : (
              <p className="form-status" role="status">Retiro en sucursal. Pago: efectivo al recoger (se registra cuando se cobre).</p>
            )}

            <h2>Datos de contacto</h2>
            <label>Nombre de quien recibe/retira<input value={entregaNombre} onChange={(e) => setEntregaNombre(e.target.value)} maxLength={150} /></label>
            <label>Teléfono<input value={entregaTelefono} onChange={(e) => setEntregaTelefono(e.target.value)} maxLength={30} /></label>
            <label>Observaciones<input value={observaciones} onChange={(e) => setObservaciones(e.target.value)} maxLength={500} /></label>

            <button className="button-primary" type="submit" disabled={submitting || items.length === 0}>
              {submitting ? "Creando pedido..." : "Confirmar pedido"}
            </button>
            <p className="form-status" role="status">Al confirmar se creará el pedido real y se reservará stock en el backend. No se procesa pago por tarjeta/QR en esta etapa.</p>
          </form>

          <aside className="surface-card order-summary">
            <h2>Resumen</h2>
            {items.map(({ producto, cantidad }) => (
              <p key={producto.id}><span>{producto.nombre} × {cantidad}</span><strong>Bs {(producto.precioVenta * cantidad).toFixed(2)}</strong></p>
            ))}
            <p className="summary-total"><span>Subtotal</span><strong>Bs {subtotal.toFixed(2)}</strong></p>
            <p>El total final y la disponibilidad se confirman en el backend al crear el pedido.</p>
          </aside>
        </div>
      )}
    </main>
  );
}
