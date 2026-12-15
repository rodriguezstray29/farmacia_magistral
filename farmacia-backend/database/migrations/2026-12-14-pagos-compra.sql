-- Migración NO destructiva (NO ejecutar automáticamente).
-- Crea tabla independiente para pagos a proveedores por compra.
-- No modifica la tabla `pagos` (pagos de clientes/pedidos/ventas).

START TRANSACTION;

CREATE TABLE IF NOT EXISTS `pagos_compra` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `compra_id` bigint(20) UNSIGNED NOT NULL,
  `proveedor_id` bigint(20) UNSIGNED NOT NULL,
  `usuario_id` bigint(20) UNSIGNED DEFAULT NULL,
  `monto` decimal(12,2) NOT NULL,
  `metodo` enum('EFECTIVO','TRANSFERENCIA','QR','TARJETA','OTRO') NOT NULL DEFAULT 'EFECTIVO',
  `fecha_pago` datetime NOT NULL DEFAULT current_timestamp(),
  `referencia` varchar(120) DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  `estado` enum('PENDIENTE','CONFIRMADO','ANULADO') NOT NULL DEFAULT 'PENDIENTE',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_pagos_compra_compra` (`compra_id`),
  KEY `idx_pagos_compra_proveedor` (`proveedor_id`),
  KEY `idx_pagos_compra_estado` (`estado`),
  KEY `idx_pagos_compra_fecha` (`fecha_pago`),
  CONSTRAINT `fk_pagos_compra_compra` FOREIGN KEY (`compra_id`) REFERENCES `compras` (`id`),
  CONSTRAINT `fk_pagos_compra_proveedor` FOREIGN KEY (`proveedor_id`) REFERENCES `proveedores` (`id`),
  CONSTRAINT `fk_pagos_compra_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

COMMIT;

-- Verificación sugerida (manual):
-- SHOW CREATE TABLE pagos_compra;
-- SELECT * FROM pagos_compra LIMIT 10;
