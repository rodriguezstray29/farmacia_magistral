-- Migración NO destructiva (NO ejecutar automáticamente).
-- Objetivo: permitir registrar "Apertura de inventario" sin simular una compra.
-- Justificación:
--   - lotes_inventario.detalle_compra_id es NOT NULL y tiene FK a detalles_compra.
--   - La apertura inicial de existencias no proviene de una compra; por eso el lote debe poder existir sin detalle_compra.
-- Impacto:
--   - No elimina datos.
--   - No modifica registros existentes.
--   - Permite NULL en detalle_compra_id para nuevos lotes de apertura.
--   - Mantiene la FK existente (MySQL permite NULL en FK).

START TRANSACTION;

ALTER TABLE `lotes_inventario`
  MODIFY COLUMN `detalle_compra_id` BIGINT(20) UNSIGNED NULL;

COMMIT;

-- Verificación sugerida (manual):
-- SHOW COLUMNS FROM lotes_inventario LIKE 'detalle_compra_id';
-- SELECT id, detalle_compra_id, producto_id, numero_lote FROM lotes_inventario ORDER BY id DESC LIMIT 10;
