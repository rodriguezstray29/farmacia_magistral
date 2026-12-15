-- 002_views_postgres.sql
-- Vistas PostgreSQL equivalentes (mismas columnas/resultado que MySQL).
-- NO ejecutar automáticamente. Aplicar después de 001_schema.sql y de migrar datos.
-- No usa DEFINER/SQL SECURITY (MySQL). En PostgreSQL el comportamiento por defecto es seguro.

BEGIN;

DROP VIEW IF EXISTS "vista_alertas_stock_minimo";
DROP VIEW IF EXISTS "vista_stock_disponible";
DROP VIEW IF EXISTS "vista_productos_por_vencer";
DROP VIEW IF EXISTS "vista_clientes_frecuentes";
DROP VIEW IF EXISTS "vista_pagos_pendientes";
DROP VIEW IF EXISTS "vista_pagos_por_metodo";
DROP VIEW IF EXISTS "vista_pedidos_pendientes";
DROP VIEW IF EXISTS "vista_productos_mas_vendidos";
DROP VIEW IF EXISTS "vista_ventas_diarias";
DROP VIEW IF EXISTS "vista_ventas_mensuales";
DROP VIEW IF EXISTS "vista_ventas_por_sucursal";

CREATE OR REPLACE VIEW "vista_stock_disponible" AS
SELECT
  p.id AS producto_id,
  p.codigo AS codigo,
  p.nombre AS producto,
  b.id AS sucursal_id,
  b.nombre AS sucursal,
  COALESCE(SUM(
    CASE
      WHEN l.estado = 'DISPONIBLE' AND l.fecha_vencimiento >= CURRENT_DATE
        THEN l.cantidad_actual
      ELSE 0
    END
  ), 0) AS stock_fisico,
  COALESCE(SUM(
    CASE
      WHEN l.estado = 'DISPONIBLE' AND l.fecha_vencimiento >= CURRENT_DATE
        THEN l.cantidad_actual
      ELSE 0
    END
  ), 0) AS stock_disponible
FROM productos p
JOIN sucursales b ON TRUE
LEFT JOIN lotes_inventario l
  ON l.producto_id = p.id AND l.sucursal_id = b.id
WHERE p.activo = TRUE AND b.activo = TRUE
GROUP BY p.id, p.codigo, p.nombre, b.id, b.nombre;

CREATE OR REPLACE VIEW "vista_alertas_stock_minimo" AS
SELECT
  sd.producto_id AS producto_id,
  sd.codigo AS codigo,
  sd.producto AS producto,
  sd.sucursal_id AS sucursal_id,
  sd.sucursal AS sucursal,
  sd.stock_disponible AS stock_disponible,
  p.stock_minimo AS stock_minimo
FROM vista_stock_disponible sd
JOIN productos p ON p.id = sd.producto_id
WHERE sd.stock_disponible <= p.stock_minimo;

CREATE OR REPLACE VIEW "vista_productos_por_vencer" AS
SELECT
  p.id AS producto_id,
  p.codigo AS codigo,
  p.nombre AS producto,
  l.numero_lote AS numero_lote,
  b.nombre AS sucursal,
  l.fecha_vencimiento AS fecha_vencimiento,
  (l.fecha_vencimiento::date - CURRENT_DATE) AS dias_para_vencer,
  l.cantidad_actual AS cantidad_actual
FROM lotes_inventario l
JOIN productos p ON p.id = l.producto_id
JOIN sucursales b ON b.id = l.sucursal_id
WHERE l.cantidad_actual > 0
  AND l.fecha_vencimiento::date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '90 days')::date
  AND l.estado = 'DISPONIBLE';

CREATE OR REPLACE VIEW "vista_clientes_frecuentes" AS
SELECT
  c.id AS cliente_id,
  c.ci AS ci,
  c.nombre_completo AS nombre_completo,
  COUNT(s.id) AS compras_realizadas,
  COALESCE(SUM(s.total), 0) AS total_comprado,
  MAX(s.fecha_venta) AS ultima_compra
FROM clientes c
LEFT JOIN ventas s ON s.cliente_id = c.id AND s.estado = 'COMPLETADA'
GROUP BY c.id, c.ci, c.nombre_completo;

CREATE OR REPLACE VIEW "vista_pagos_pendientes" AS
SELECT
  p.id AS pago_id,
  p.pedido_id AS pedido_id,
  p.venta_id AS venta_id,
  p.metodo AS metodo,
  p.monto AS monto,
  p.referencia_externa AS referencia_externa,
  p.fecha_creacion AS fecha_creacion
FROM pagos p
WHERE p.estado = 'PENDIENTE';

CREATE OR REPLACE VIEW "vista_pagos_por_metodo" AS
SELECT
  pagos.metodo AS metodo,
  pagos.estado AS estado,
  COUNT(*) AS cantidad_pagos,
  SUM(pagos.monto) AS monto_total
FROM pagos
GROUP BY pagos.metodo, pagos.estado;

CREATE OR REPLACE VIEW "vista_pedidos_pendientes" AS
SELECT
  o.id AS id,
  o.codigo_pedido AS codigo_pedido,
  c.ci AS ci,
  c.nombre_completo AS cliente,
  c.telefono AS telefono,
  o.tipo_entrega AS tipo_entrega,
  o.estado AS estado,
  o.fecha_pedido AS fecha_pedido,
  o.total AS total
FROM pedidos o
JOIN clientes c ON c.id = o.cliente_id
WHERE o.estado IN ('PENDIENTE','RESERVADO','CONFIRMADO','EN_PREPARACION','LISTO_PARA_RETIRO','EN_CAMINO');

CREATE OR REPLACE VIEW "vista_productos_mas_vendidos" AS
SELECT
  p.id AS producto_id,
  p.codigo AS codigo,
  p.nombre AS producto,
  SUM(sd.cantidad) AS unidades_vendidas,
  SUM(sd.subtotal) AS importe_vendido
FROM detalles_venta sd
JOIN productos p ON p.id = sd.producto_id
JOIN ventas s ON s.id = sd.venta_id
WHERE s.estado = 'COMPLETADA'
GROUP BY p.id, p.codigo, p.nombre;

CREATE OR REPLACE VIEW "vista_ventas_diarias" AS
SELECT
  CAST(ventas.fecha_venta AS date) AS fecha,
  COUNT(*) AS cantidad_ventas,
  SUM(ventas.subtotal) AS subtotal,
  SUM(ventas.descuento) AS descuentos,
  SUM(ventas.total) AS total_ventas
FROM ventas
WHERE ventas.estado = 'COMPLETADA'
GROUP BY CAST(ventas.fecha_venta AS date);

CREATE OR REPLACE VIEW "vista_ventas_mensuales" AS
SELECT
  EXTRACT(YEAR FROM ventas.fecha_venta)::int AS gestion,
  EXTRACT(MONTH FROM ventas.fecha_venta)::int AS mes,
  COUNT(*) AS cantidad_ventas,
  SUM(ventas.total) AS total_ventas
FROM ventas
WHERE ventas.estado = 'COMPLETADA'
GROUP BY EXTRACT(YEAR FROM ventas.fecha_venta), EXTRACT(MONTH FROM ventas.fecha_venta);

CREATE OR REPLACE VIEW "vista_ventas_por_sucursal" AS
SELECT
  b.id AS sucursal_id,
  b.nombre AS sucursal,
  COUNT(s.id) AS cantidad_ventas,
  COALESCE(SUM(s.total), 0) AS total_ventas
FROM sucursales b
LEFT JOIN ventas s ON s.sucursal_id = b.id AND s.estado = 'COMPLETADA'
GROUP BY b.id, b.nombre;

COMMIT;
