-- 001_schema_postgres.sql
-- Esquema PostgreSQL equivalente para Farmacia Magistral (local/Neon).
-- Fuente definitiva: database/farmacia_magistral_test.sql (dump XAMPP completo).
-- NO ejecutar automaticamente. No modifica XAMPP/MySQL. Revisar antes de aplicar.
-- Objetivo: conservar 46 tablas, nombres de columnas y relaciones.

BEGIN;
SET LOCAL session_replication_role = 'replica';

-- ------------------------------------------------------------
-- Tabla: asignaciones_entrega
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "asignaciones_entrega" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "pedido_id" BIGINT NOT NULL,
  "usuario_id" BIGINT DEFAULT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'ASIGNADO',
  "fecha_asignacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fecha_entrega" TIMESTAMP DEFAULT NULL,
  "receptor_nombre" varchar(150) DEFAULT NULL,
  "observaciones" text DEFAULT NULL,
  CONSTRAINT "chk_asignaciones_entrega_estado" CHECK ("estado" IN ('ASIGNADO', 'EN_CAMINO', 'ENTREGADO', 'NO_ENTREGADO', 'CANCELADO'))
);

-- ------------------------------------------------------------
-- Tabla: carritos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "carritos" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "cliente_id" BIGINT NOT NULL,
  "sucursal_id" BIGINT NOT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'ACTIVO',
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chk_carritos_estado" CHECK ("estado" IN ('ACTIVO', 'CONVERTIDO', 'ABANDONADO'))
);

-- ------------------------------------------------------------
-- Tabla: categorias
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "categorias" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "nombre" varchar(100) NOT NULL,
  "descripcion" varchar(255) DEFAULT NULL,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE
);

-- ------------------------------------------------------------
-- Tabla: clientes
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "clientes" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "ci" varchar(30) NOT NULL,
  "nombre_completo" varchar(150) NOT NULL,
  "correo_electronico" varchar(150) DEFAULT NULL,
  "telefono" varchar(30) NOT NULL,
  "hash_contrasena" varchar(255) NOT NULL,
  "fecha_registro" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE,
  "acepta_notificaciones" BOOLEAN NOT NULL DEFAULT TRUE,
  "puntos_disponibles" INTEGER NOT NULL DEFAULT 0,
  "puntos_acumulados" INTEGER NOT NULL DEFAULT 0,
  "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: codigos_promocion
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "codigos_promocion" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "promocion_id" BIGINT NOT NULL,
  "codigo" varchar(50) NOT NULL,
  "limite_usos" INTEGER DEFAULT NULL,
  "usos_actuales" INTEGER NOT NULL DEFAULT 0,
  "fecha_inicio" TIMESTAMP NOT NULL,
  "fecha_fin" TIMESTAMP NOT NULL,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE
);

-- ------------------------------------------------------------
-- Tabla: compras
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "compras" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "sucursal_id" BIGINT NOT NULL,
  "proveedor_id" BIGINT NOT NULL,
  "usuario_id" BIGINT NOT NULL,
  "numero_documento" varchar(80) DEFAULT NULL,
  "fecha_compra" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "subtotal" decimal(12,2) NOT NULL DEFAULT 0.00,
  "descuento" decimal(12,2) NOT NULL DEFAULT 0.00,
  "total" decimal(12,2) NOT NULL DEFAULT 0.00,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'REGISTRADA',
  "observaciones" text DEFAULT NULL,
  CONSTRAINT "chk_compras_estado" CHECK ("estado" IN ('REGISTRADA', 'ANULADA'))
);

-- ------------------------------------------------------------
-- Tabla: comprobantes
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "comprobantes" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "venta_id" BIGINT NOT NULL,
  "numero_comprobante" varchar(60) NOT NULL,
  "tipo" VARCHAR(20) NOT NULL DEFAULT 'COMPROBANTE_INTERNO',
  "nit_cliente" varchar(30) DEFAULT NULL,
  "razon_social" varchar(180) DEFAULT NULL,
  "subtotal" decimal(12,2) NOT NULL,
  "descuento" decimal(12,2) NOT NULL DEFAULT 0.00,
  "total" decimal(12,2) NOT NULL,
  "fecha_emision" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "archivo_url" varchar(500) DEFAULT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'EMITIDO',
  CONSTRAINT "chk_comprobantes_tipo" CHECK ("tipo" IN ('COMPROBANTE_INTERNO', 'RECIBO', 'NOTA_VENTA')),
  CONSTRAINT "chk_comprobantes_estado" CHECK ("estado" IN ('BORRADOR', 'EMITIDO', 'ANULADO', 'ERROR_EMISION'))
);

-- ------------------------------------------------------------
-- Tabla: configuracion_facturacion
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "configuracion_facturacion" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "sucursal_id" BIGINT NOT NULL,
  "razon_social" varchar(180) DEFAULT NULL,
  "nit_emisor" varchar(30) DEFAULT NULL,
  "direccion_fiscal" varchar(255) DEFAULT NULL,
  "telefono" varchar(30) DEFAULT NULL,
  "modalidad_facturacion" varchar(100) DEFAULT NULL,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: configuracion_sistema
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "configuracion_sistema" (
  "clave" varchar(100) NOT NULL,
  "valor" varchar(500) NOT NULL,
  "descripcion" varchar(255) DEFAULT NULL,
  "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: conteos_inventario
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "conteos_inventario" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "sucursal_id" BIGINT NOT NULL,
  "usuario_id" BIGINT NOT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'BORRADOR',
  "fecha_inicio" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fecha_cierre" TIMESTAMP DEFAULT NULL,
  "observaciones" text DEFAULT NULL,
  CONSTRAINT "chk_conteos_inventario_estado" CHECK ("estado" IN ('BORRADOR', 'EN_CONTEO', 'CERRADO', 'ANULADO'))
);

-- ------------------------------------------------------------
-- Tabla: detalles_carrito
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "detalles_carrito" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "carrito_id" BIGINT NOT NULL,
  "producto_id" BIGINT NOT NULL,
  "cantidad" INTEGER NOT NULL,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: detalles_compra
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "detalles_compra" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "compra_id" BIGINT NOT NULL,
  "producto_id" BIGINT NOT NULL,
  "cantidad" INTEGER NOT NULL,
  "costo_unitario" decimal(12,2) NOT NULL,
  "subtotal" decimal(12,2) NOT NULL
);

-- ------------------------------------------------------------
-- Tabla: detalles_conteo_inventario
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "detalles_conteo_inventario" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "conteo_id" BIGINT NOT NULL,
  "lote_id" BIGINT NOT NULL,
  "cantidad_sistema" INTEGER NOT NULL,
  "cantidad_contada" INTEGER NOT NULL,
  "motivo" varchar(255) DEFAULT NULL
);

-- ------------------------------------------------------------
-- Tabla: detalles_pedido
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "detalles_pedido" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "pedido_id" BIGINT NOT NULL,
  "producto_id" BIGINT NOT NULL,
  "cantidad" INTEGER NOT NULL,
  "precio_unitario" decimal(12,2) NOT NULL,
  "descuento_unitario" decimal(12,2) NOT NULL DEFAULT 0.00,
  "subtotal" decimal(12,2) NOT NULL
);

-- ------------------------------------------------------------
-- Tabla: detalles_venta
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "detalles_venta" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "venta_id" BIGINT NOT NULL,
  "producto_id" BIGINT NOT NULL,
  "lote_id" BIGINT NOT NULL,
  "cantidad" INTEGER NOT NULL,
  "precio_unitario" decimal(12,2) NOT NULL,
  "descuento_unitario" decimal(12,2) NOT NULL DEFAULT 0.00,
  "subtotal" decimal(12,2) NOT NULL
);

-- ------------------------------------------------------------
-- Tabla: direcciones_clientes
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "direcciones_clientes" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "cliente_id" BIGINT NOT NULL,
  "zona_delivery_id" BIGINT DEFAULT NULL,
  "alias" varchar(60) DEFAULT NULL,
  "direccion" varchar(255) NOT NULL,
  "referencia" varchar(255) DEFAULT NULL,
  "ciudad" varchar(100) NOT NULL DEFAULT 'La Paz',
  "es_principal" BOOLEAN NOT NULL DEFAULT FALSE,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: documentos_generados
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "documentos_generados" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "tipo" VARCHAR(20) NOT NULL,
  "nombre_archivo" varchar(255) NOT NULL,
  "clave_almacenamiento" varchar(500) NOT NULL,
  "tipo_mime" varchar(100) NOT NULL DEFAULT 'application/pdf',
  "tamano_bytes" BIGINT DEFAULT NULL,
  "filtros" TEXT DEFAULT NULL CHECK (json_valid(`filtros`)),
  "usuario_id" BIGINT DEFAULT NULL,
  "cliente_id" BIGINT DEFAULT NULL,
  "venta_id" BIGINT DEFAULT NULL,
  "pedido_id" BIGINT DEFAULT NULL,
  "fecha_generacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chk_documentos_generados_tipo" CHECK ("tipo" IN ('REPORTE_VENTAS', 'REPORTE_FINANCIERO', 'REPORTE_INVENTARIO', 'REPORTE_VENCIMIENTOS', 'REPORTE_COMPRAS', 'HISTORIAL_CLIENTE', 'AUDITORIA', 'COMPROBANTE', 'OTRO'))
);

-- ------------------------------------------------------------
-- Tabla: eventos_entrega
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "eventos_entrega" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "asignacion_id" BIGINT NOT NULL,
  "usuario_id" BIGINT DEFAULT NULL,
  "estado" varchar(40) NOT NULL,
  "detalle" varchar(500) DEFAULT NULL,
  "fecha_evento" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: eventos_pago
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "eventos_pago" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "pago_id" BIGINT NOT NULL,
  "tipo" VARCHAR(20) NOT NULL,
  "monto" decimal(12,2) DEFAULT NULL,
  "referencia_externa" varchar(180) DEFAULT NULL,
  "respuesta_proveedor" TEXT DEFAULT NULL CHECK (json_valid(`respuesta_proveedor`)),
  "usuario_id" BIGINT DEFAULT NULL,
  "detalle" varchar(500) DEFAULT NULL,
  "fecha_evento" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chk_eventos_pago_tipo" CHECK ("tipo" IN ('CREADO', 'PENDIENTE', 'CONFIRMADO', 'RECHAZADO', 'REEMBOLSO_SOLICITADO', 'REEMBOLSO_PARCIAL', 'REEMBOLSADO', 'ERROR'))
);

-- ------------------------------------------------------------
-- Tabla: historial_estados_pedido
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "historial_estados_pedido" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "pedido_id" BIGINT NOT NULL,
  "usuario_id" BIGINT DEFAULT NULL,
  "estado_anterior" varchar(40) DEFAULT NULL,
  "estado_nuevo" varchar(40) NOT NULL,
  "comentario" varchar(255) DEFAULT NULL,
  "fecha_cambio" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: lotes_inventario
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "lotes_inventario" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "detalle_compra_id" BIGINT DEFAULT NULL,
  "sucursal_id" BIGINT NOT NULL,
  "producto_id" BIGINT NOT NULL,
  "numero_lote" varchar(100) NOT NULL,
  "fecha_fabricacion" date DEFAULT NULL,
  "fecha_vencimiento" date NOT NULL,
  "cantidad_inicial" INTEGER NOT NULL,
  "cantidad_actual" INTEGER NOT NULL,
  "costo_unitario" decimal(12,2) NOT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'DISPONIBLE',
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chk_lotes_inventario_estado" CHECK ("estado" IN ('DISPONIBLE', 'AGOTADO', 'VENCIDO', 'BLOQUEADO'))
);

-- ------------------------------------------------------------
-- Tabla: movimientos_inventario
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "movimientos_inventario" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "sucursal_id" BIGINT NOT NULL,
  "producto_id" BIGINT NOT NULL,
  "lote_id" BIGINT DEFAULT NULL,
  "usuario_id" BIGINT DEFAULT NULL,
  "tipo" VARCHAR(20) NOT NULL,
  "cantidad" INTEGER NOT NULL,
  "referencia_tipo" varchar(40) DEFAULT NULL,
  "referencia_id" BIGINT DEFAULT NULL,
  "motivo" varchar(255) DEFAULT NULL,
  "fecha_movimiento" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chk_movimientos_inventario_tipo" CHECK ("tipo" IN ('ENTRADA_COMPRA', 'SALIDA_VENTA', 'RESERVA', 'LIBERACION_RESERVA', 'AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO', 'DEVOLUCION', 'VENCIMIENTO'))
);

-- ------------------------------------------------------------
-- Tabla: notificaciones
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "notificaciones" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "cliente_id" BIGINT DEFAULT NULL,
  "usuario_id" BIGINT DEFAULT NULL,
  "canal" VARCHAR(20) NOT NULL DEFAULT 'SISTEMA',
  "titulo" varchar(150) NOT NULL,
  "mensaje" text NOT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
  "fecha_envio" TIMESTAMP DEFAULT NULL,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chk_notificaciones_canal" CHECK ("canal" IN ('SISTEMA', 'EMAIL')),
  CONSTRAINT "chk_notificaciones_estado" CHECK ("estado" IN ('PENDIENTE', 'ENVIADA', 'LEIDA', 'FALLIDA'))
);

-- ------------------------------------------------------------
-- Tabla: pagos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "pagos" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "venta_id" BIGINT DEFAULT NULL,
  "pedido_id" BIGINT DEFAULT NULL,
  "metodo" VARCHAR(20) NOT NULL,
  "monto" decimal(12,2) NOT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
  "referencia_externa" varchar(150) DEFAULT NULL,
  "fecha_pago" TIMESTAMP DEFAULT NULL,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chk_pagos_metodo" CHECK ("metodo" IN ('EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'QR', 'OTRO')),
  CONSTRAINT "chk_pagos_estado" CHECK ("estado" IN ('PENDIENTE', 'CONFIRMADO', 'RECHAZADO', 'REEMBOLSO_PARCIAL', 'REEMBOLSADO'))
);

-- ------------------------------------------------------------
-- Tabla: pagos_compra
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "pagos_compra" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "compra_id" BIGINT NOT NULL,
  "proveedor_id" BIGINT NOT NULL,
  "usuario_id" BIGINT DEFAULT NULL,
  "monto" decimal(12,2) NOT NULL,
  "metodo" VARCHAR(20) NOT NULL DEFAULT 'EFECTIVO',
  "fecha_pago" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "referencia" varchar(120) DEFAULT NULL,
  "observaciones" text DEFAULT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chk_pagos_compra_metodo" CHECK ("metodo" IN ('EFECTIVO', 'TRANSFERENCIA', 'QR', 'TARJETA', 'OTRO')),
  CONSTRAINT "chk_pagos_compra_estado" CHECK ("estado" IN ('PENDIENTE', 'CONFIRMADO', 'ANULADO'))
);

-- ------------------------------------------------------------
-- Tabla: pedidos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "pedidos" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "codigo_pedido" varchar(40) NOT NULL,
  "cliente_id" BIGINT NOT NULL,
  "sucursal_id" BIGINT NOT NULL,
  "direccion_id" BIGINT DEFAULT NULL,
  "zona_delivery_id" BIGINT DEFAULT NULL,
  "tipo_entrega" VARCHAR(20) NOT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
  "momento_pago" VARCHAR(20) NOT NULL DEFAULT 'AL_PEDIR',
  "fecha_pedido" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fecha_reserva_hasta" TIMESTAMP DEFAULT NULL,
  "subtotal" decimal(12,2) NOT NULL DEFAULT 0.00,
  "descuento" decimal(12,2) NOT NULL DEFAULT 0.00,
  "costo_delivery" decimal(12,2) NOT NULL DEFAULT 0.00,
  "total" decimal(12,2) NOT NULL DEFAULT 0.00,
  "codigo_promocional_id" BIGINT DEFAULT NULL,
  "observaciones" text DEFAULT NULL,
  "entrega_nombre" varchar(150) DEFAULT NULL,
  "entrega_telefono" varchar(30) DEFAULT NULL,
  "entrega_direccion" text DEFAULT NULL,
  "entrega_referencia" varchar(255) DEFAULT NULL,
  CONSTRAINT "chk_pedidos_tipo_entrega" CHECK ("tipo_entrega" IN ('DELIVERY', 'RETIRO_SUCURSAL')),
  CONSTRAINT "chk_pedidos_estado" CHECK ("estado" IN ('PENDIENTE', 'RESERVADO', 'CONFIRMADO', 'EN_PREPARACION', 'LISTO_PARA_RETIRO', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO', 'VENCIDO')),
  CONSTRAINT "chk_pedidos_momento_pago" CHECK ("momento_pago" IN ('AL_PEDIR', 'AL_RETIRAR', 'AL_RECIBIR'))
);

-- ------------------------------------------------------------
-- Tabla: permisos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "permisos" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "codigo" varchar(100) NOT NULL,
  "nombre" varchar(100) NOT NULL,
  "descripcion" varchar(255) DEFAULT NULL
);

-- ------------------------------------------------------------
-- Tabla: productos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "productos" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "categoria_id" BIGINT NOT NULL,
  "proveedor_principal_id" BIGINT DEFAULT NULL,
  "codigo" varchar(60) NOT NULL,
  "nombre" varchar(180) NOT NULL,
  "principio_activo" varchar(180) DEFAULT NULL,
  "codigo_barras" varchar(80) DEFAULT NULL,
  "laboratorio" varchar(150) DEFAULT NULL,
  "forma_farmaceutica" varchar(100) DEFAULT NULL,
  "registro_sanitario" varchar(100) DEFAULT NULL,
  "stock_minimo" INTEGER NOT NULL DEFAULT 0,
  "temperatura_almacenamiento" varchar(120) DEFAULT NULL,
  "descripcion" text DEFAULT NULL,
  "presentacion" varchar(100) DEFAULT NULL,
  "concentracion" varchar(100) DEFAULT NULL,
  "unidad_medida" varchar(40) DEFAULT NULL,
  "precio_venta" decimal(12,2) NOT NULL,
  "ultimo_costo" decimal(12,2) DEFAULT NULL,
  "costo_promedio" decimal(12,2) DEFAULT NULL,
  "requiere_receta" BOOLEAN NOT NULL DEFAULT FALSE,
  "es_esencial" BOOLEAN NOT NULL DEFAULT FALSE,
  "imagen_url" varchar(500) DEFAULT NULL,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: productos_promocion
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "productos_promocion" (
  "promocion_id" BIGINT NOT NULL,
  "producto_id" BIGINT NOT NULL
);

-- ------------------------------------------------------------
-- Tabla: promociones
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "promociones" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "nombre" varchar(150) NOT NULL,
  "descripcion" text DEFAULT NULL,
  "tipo" VARCHAR(20) NOT NULL,
  "aplica_a" VARCHAR(21) NOT NULL DEFAULT 'TODOS',
  "valor" decimal(12,2) NOT NULL,
  "fecha_inicio" TIMESTAMP NOT NULL,
  "fecha_fin" TIMESTAMP NOT NULL,
  "compra_minima" decimal(12,2) NOT NULL DEFAULT 0.00,
  "aplica_esenciales" BOOLEAN NOT NULL DEFAULT FALSE,
  "uso_maximo" INTEGER DEFAULT NULL,
  "usos_actuales" INTEGER NOT NULL DEFAULT 0,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT "chk_promociones_tipo" CHECK ("tipo" IN ('PORCENTAJE', 'MONTO_FIJO', 'PRECIO_ESPECIAL', 'PUNTOS_EXTRA')),
  CONSTRAINT "chk_promociones_aplica_a" CHECK ("aplica_a" IN ('TODOS', 'PRODUCTOS_ESPECIFICOS'))
);

-- ------------------------------------------------------------
-- Tabla: proveedores
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "proveedores" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "nombre" varchar(150) NOT NULL,
  "nit_ci" varchar(30) DEFAULT NULL,
  "contacto" varchar(120) DEFAULT NULL,
  "telefono" varchar(30) DEFAULT NULL,
  "correo_electronico" varchar(150) DEFAULT NULL,
  "direccion" varchar(255) DEFAULT NULL,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: reembolsos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "reembolsos" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "pago_id" BIGINT NOT NULL,
  "monto" decimal(12,2) NOT NULL,
  "motivo" varchar(255) DEFAULT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
  "referencia_externa" varchar(180) DEFAULT NULL,
  "usuario_id" BIGINT DEFAULT NULL,
  "fecha_solicitud" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fecha_resolucion" TIMESTAMP DEFAULT NULL,
  CONSTRAINT "chk_reembolsos_estado" CHECK ("estado" IN ('PENDIENTE', 'CONFIRMADO', 'RECHAZADO'))
);

-- ------------------------------------------------------------
-- Tabla: registros_auditoria
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "registros_auditoria" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "usuario_id" BIGINT DEFAULT NULL,
  "cliente_id" BIGINT DEFAULT NULL,
  "sucursal_id" BIGINT DEFAULT NULL,
  "accion" varchar(80) NOT NULL,
  "modulo" varchar(80) NOT NULL,
  "entidad" varchar(100) DEFAULT NULL,
  "entidad_id" BIGINT DEFAULT NULL,
  "descripcion" varchar(500) DEFAULT NULL,
  "valores_anteriores" TEXT DEFAULT NULL CHECK (json_valid(`valores_anteriores`)),
  "valores_nuevos" TEXT DEFAULT NULL CHECK (json_valid(`valores_nuevos`)),
  "direccion_ip" varchar(45) DEFAULT NULL,
  "agente_usuario" varchar(500) DEFAULT NULL,
  "fecha_evento" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: reservas_inventario
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "reservas_inventario" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "pedido_id" BIGINT NOT NULL,
  "detalle_pedido_id" BIGINT NOT NULL,
  "lote_id" BIGINT NOT NULL,
  "cantidad" INTEGER NOT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'ACTIVA',
  "fecha_reserva" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fecha_expiracion" TIMESTAMP DEFAULT NULL,
  CONSTRAINT "chk_reservas_inventario_estado" CHECK ("estado" IN ('ACTIVA', 'CONSUMIDA', 'LIBERADA', 'VENCIDA'))
);

-- ------------------------------------------------------------
-- Tabla: roles
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "roles" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "nombre" varchar(50) NOT NULL,
  "descripcion" varchar(255) DEFAULT NULL,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: roles_permisos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "roles_permisos" (
  "rol_id" BIGINT NOT NULL,
  "permiso_id" BIGINT NOT NULL
);

-- ------------------------------------------------------------
-- Tabla: sesiones_usuario
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "sesiones_usuario" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "usuario_id" BIGINT DEFAULT NULL,
  "cliente_id" BIGINT DEFAULT NULL,
  "token_hash" char(64) NOT NULL,
  "direccion_ip" varchar(45) DEFAULT NULL,
  "agente_usuario" varchar(500) DEFAULT NULL,
  "fecha_expiracion" TIMESTAMP NOT NULL,
  "fecha_revocacion" TIMESTAMP DEFAULT NULL,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: sucursales
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "sucursales" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "nombre" varchar(120) NOT NULL,
  "direccion" varchar(255) NOT NULL,
  "telefono" varchar(30) DEFAULT NULL,
  "ciudad" varchar(100) NOT NULL DEFAULT 'La Paz',
  "activo" BOOLEAN NOT NULL DEFAULT TRUE,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: tokens_restablecimiento_contrasena
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "tokens_restablecimiento_contrasena" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "usuario_id" BIGINT DEFAULT NULL,
  "cliente_id" BIGINT DEFAULT NULL,
  "token_hash" char(64) NOT NULL,
  "fecha_expiracion" TIMESTAMP NOT NULL,
  "fecha_uso" TIMESTAMP DEFAULT NULL,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: transacciones_puntos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "transacciones_puntos" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "cliente_id" BIGINT NOT NULL,
  "venta_id" BIGINT DEFAULT NULL,
  "tipo" VARCHAR(20) NOT NULL,
  "puntos" INTEGER NOT NULL,
  "descripcion" varchar(255) DEFAULT NULL,
  "fecha_movimiento" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "vence_at" TIMESTAMP DEFAULT NULL,
  "referencia_tipo" varchar(40) DEFAULT NULL,
  "referencia_id" BIGINT DEFAULT NULL,
  CONSTRAINT "chk_transacciones_puntos_tipo" CHECK ("tipo" IN ('ACUMULACION', 'CANJE', 'AJUSTE', 'REVERSA'))
);

-- ------------------------------------------------------------
-- Tabla: usos_codigos_promocion
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "usos_codigos_promocion" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "codigo_promocional_id" BIGINT NOT NULL,
  "cliente_id" BIGINT NOT NULL,
  "pedido_id" BIGINT DEFAULT NULL,
  "venta_id" BIGINT DEFAULT NULL,
  "descuento_aplicado" decimal(12,2) NOT NULL DEFAULT 0.00,
  "fecha_uso" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: usuarios
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "usuarios" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "nombre_completo" varchar(150) NOT NULL,
  "nombre_usuario" varchar(60) NOT NULL,
  "correo_electronico" varchar(150) DEFAULT NULL,
  "hash_contrasena" varchar(255) NOT NULL,
  "telefono" varchar(30) DEFAULT NULL,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE,
  "ultimo_acceso" TIMESTAMP DEFAULT NULL,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Tabla: usuarios_roles
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "usuarios_roles" (
  "usuario_id" BIGINT NOT NULL,
  "rol_id" BIGINT NOT NULL
);

-- ------------------------------------------------------------
-- Tabla: usuarios_sucursales
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "usuarios_sucursales" (
  "sucursal_id" BIGINT NOT NULL,
  "usuario_id" BIGINT NOT NULL,
  "es_principal" BOOLEAN NOT NULL DEFAULT FALSE,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE
);

-- ------------------------------------------------------------
-- Tabla: ventas
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "ventas" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "pedido_id" BIGINT DEFAULT NULL,
  "cliente_id" BIGINT NOT NULL,
  "sucursal_id" BIGINT NOT NULL,
  "usuario_id" BIGINT DEFAULT NULL,
  "origen" VARCHAR(20) NOT NULL DEFAULT 'MOSTRADOR',
  "fecha_venta" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "subtotal" decimal(12,2) NOT NULL,
  "descuento" decimal(12,2) NOT NULL DEFAULT 0.00,
  "total" decimal(12,2) NOT NULL,
  "estado" VARCHAR(20) NOT NULL DEFAULT 'COMPLETADA',
  "observaciones" text DEFAULT NULL,
  CONSTRAINT "chk_ventas_origen" CHECK ("origen" IN ('MOSTRADOR', 'PEDIDO_WEB', 'OTRO')),
  CONSTRAINT "chk_ventas_estado" CHECK ("estado" IN ('COMPLETADA', 'ANULADA', 'DEVUELTA'))
);

-- ------------------------------------------------------------
-- Tabla: zonas_entrega
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "zonas_entrega" (
  "id" BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  "sucursal_id" BIGINT NOT NULL,
  "nombre" varchar(100) NOT NULL,
  "descripcion" varchar(255) DEFAULT NULL,
  "tarifa" decimal(10,2) NOT NULL DEFAULT 0.00,
  "activo" BOOLEAN NOT NULL DEFAULT TRUE
);

COMMIT;
