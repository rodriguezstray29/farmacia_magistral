-- Migración (preparada, NO ejecutada)
-- Objetivo: corregir doble descuento de stock disponible.
-- Contexto:
--   - OrdersService.createFromCart descuenta lotes_inventario.cantidad_actual al reservar.
--   - reservas_inventario se conserva para trazabilidad/estado de la reserva.
--   - La vista anterior restaba reservas ACTIVAS además del descuento ya aplicado al lote,
--     causando doble descuento.
-- Esta migración mantiene las columnas (stock_fisico, stock_disponible) para compatibilidad.

CREATE OR REPLACE SQL SECURITY INVOKER VIEW `vista_stock_disponible` AS
SELECT
  `p`.`id` AS `producto_id`,
  `p`.`codigo` AS `codigo`,
  `p`.`nombre` AS `producto`,
  `b`.`id` AS `sucursal_id`,
  `b`.`nombre` AS `sucursal`,
  COALESCE(SUM(
    CASE
      WHEN `l`.`estado` = 'DISPONIBLE' AND `l`.`fecha_vencimiento` >= CURDATE()
        THEN `l`.`cantidad_actual`
      ELSE 0
    END
  ), 0) AS `stock_fisico`,
  COALESCE(SUM(
    CASE
      WHEN `l`.`estado` = 'DISPONIBLE' AND `l`.`fecha_vencimiento` >= CURDATE()
        THEN `l`.`cantidad_actual`
      ELSE 0
    END
  ), 0) AS `stock_disponible`
FROM ((`productos` `p`
JOIN `sucursales` `b`)
LEFT JOIN `lotes_inventario` `l`
  ON (`l`.`producto_id` = `p`.`id` AND `l`.`sucursal_id` = `b`.`id`))
WHERE `p`.`activo` = 1 AND `b`.`activo` = 1
GROUP BY `p`.`id`, `p`.`codigo`, `p`.`nombre`, `b`.`id`, `b`.`nombre`;

-- vista_alertas_stock_minimo depende de vista_stock_disponible y no requiere cambio de definición.
-- Se recrea opcionalmente para asegurar que use la vista actualizada.
CREATE OR REPLACE SQL SECURITY INVOKER VIEW `vista_alertas_stock_minimo` AS
SELECT
  `sd`.`producto_id` AS `producto_id`,
  `sd`.`codigo` AS `codigo`,
  `sd`.`producto` AS `producto`,
  `sd`.`sucursal_id` AS `sucursal_id`,
  `sd`.`sucursal` AS `sucursal`,
  `sd`.`stock_disponible` AS `stock_disponible`,
  `p`.`stock_minimo` AS `stock_minimo`
FROM (`vista_stock_disponible` `sd`
JOIN `productos` `p` ON (`p`.`id` = `sd`.`producto_id`))
WHERE `sd`.`stock_disponible` <= `p`.`stock_minimo`;
