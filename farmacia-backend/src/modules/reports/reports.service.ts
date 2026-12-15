import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { dbQuery, getDbDialect, sqlCastDate, sqlStringAgg } from '../../common/db/db-dialect.js';

export interface PurchaseReportFilters {
  proveedorId?: number;
  productoId?: number;
  fechaInicio?: string;
  fechaFin?: string;
}

@Injectable()
export class ReportsService {
  private readonly dbDialect;

  constructor(@InjectDataSource() private readonly ds: DataSource) {
    this.dbDialect = getDbDialect(this.ds);
  }

  stockDisponible() { return dbQuery(this.ds, this.dbDialect, 'SELECT * FROM vista_stock_disponible'); }
  productosPorVencer() { return dbQuery(this.ds, this.dbDialect, 'SELECT * FROM vista_productos_por_vencer'); }
  ventasDiarias() { return dbQuery(this.ds, this.dbDialect, 'SELECT * FROM vista_ventas_diarias'); }
  ventasMensuales() { return dbQuery(this.ds, this.dbDialect, 'SELECT * FROM vista_ventas_mensuales'); }
  productosMasVendidos() { return dbQuery(this.ds, this.dbDialect, 'SELECT * FROM vista_productos_mas_vendidos'); }
  pedidosPendientes() { return dbQuery(this.ds, this.dbDialect, 'SELECT * FROM vista_pedidos_pendientes'); }
  pagosPorMetodo() { return dbQuery(this.ds, this.dbDialect, 'SELECT * FROM vista_pagos_por_metodo'); }
  pagosPendientes() { return dbQuery(this.ds, this.dbDialect, 'SELECT * FROM vista_pagos_pendientes'); }
  ventasPorSucursal() { return dbQuery(this.ds, this.dbDialect, 'SELECT * FROM vista_ventas_por_sucursal'); }
  alertasStockMinimo() { return dbQuery(this.ds, this.dbDialect, 'SELECT * FROM vista_alertas_stock_minimo'); }
  clientesFrecuentes() { return dbQuery(this.ds, this.dbDialect, 'SELECT * FROM vista_clientes_frecuentes'); }


  async ventasDetalle(filters: { fechaInicio?: string; fechaFin?: string; productoId?: number; estado?: string }) {
    const where: string[] = ['1=1'];
    const params: any[] = [];
    if (filters.fechaInicio) { where.push(`${sqlCastDate(this.dbDialect, 'v.fecha_venta')} >= ?`); params.push(filters.fechaInicio); }
    if (filters.fechaFin) { where.push(`${sqlCastDate(this.dbDialect, 'v.fecha_venta')} <= ?`); params.push(filters.fechaFin); }
    if (filters.estado) { where.push('v.estado = ?'); params.push(filters.estado); }
    if (filters.productoId) {
      where.push('EXISTS (SELECT 1 FROM detalles_venta dvf WHERE dvf.venta_id = v.id AND dvf.producto_id = ?)');
      params.push(filters.productoId);
    }

    const sql = `
      SELECT
        v.id AS venta_id,
        v.fecha_venta,
        v.pedido_id,
        p.codigo_pedido,
        v.cliente_id,
        COALESCE(c.nombre_completo, CONCAT('Cliente #', v.cliente_id)) AS cliente_nombre,
        v.estado,
        v.total,
        COALESCE(SUM(dv.cantidad), 0) AS cantidad_productos,
        COALESCE(${sqlStringAgg(this.dbDialect, 'pr.nombre', ', ', 'pr.nombre')}, '') AS productos
      FROM ventas v
      LEFT JOIN clientes c ON c.id = v.cliente_id
      LEFT JOIN pedidos p ON p.id = v.pedido_id
      LEFT JOIN detalles_venta dv ON dv.venta_id = v.id
      LEFT JOIN productos pr ON pr.id = dv.producto_id
      WHERE ${where.join(' AND ')}
      GROUP BY v.id, v.fecha_venta, v.pedido_id, p.codigo_pedido, v.cliente_id, c.nombre_completo, v.estado, v.total
      ORDER BY v.fecha_venta DESC, v.id DESC
    `;
    return dbQuery(this.ds, this.dbDialect, sql, params);
  }

  async ventasProductosVendidos(filters: { fechaInicio?: string; fechaFin?: string; productoId?: number; estado?: string }) {
    const where: string[] = ['1=1'];
    const params: any[] = [];
    if (filters.fechaInicio) { where.push(`${sqlCastDate(this.dbDialect, 'v.fecha_venta')} >= ?`); params.push(filters.fechaInicio); }
    if (filters.fechaFin) { where.push(`${sqlCastDate(this.dbDialect, 'v.fecha_venta')} <= ?`); params.push(filters.fechaFin); }
    if (filters.estado) { where.push('v.estado = ?'); params.push(filters.estado); }
    if (filters.productoId) { where.push('pr.id = ?'); params.push(filters.productoId); }

    const sql = `
      SELECT
        pr.id AS producto_id,
        pr.codigo,
        pr.nombre,
        COALESCE(SUM(dv.cantidad), 0) AS cantidad_vendida,
        COUNT(DISTINCT dv.venta_id) AS numero_ventas,
        COALESCE(SUM(dv.subtotal), 0) AS importe_total
      FROM detalles_venta dv
      INNER JOIN ventas v ON v.id = dv.venta_id
      INNER JOIN productos pr ON pr.id = dv.producto_id
      WHERE ${where.join(' AND ')}
      GROUP BY pr.id, pr.codigo, pr.nombre
      ORDER BY cantidad_vendida DESC, pr.nombre ASC
    `;
    return dbQuery(this.ds, this.dbDialect, sql, params);
  }
  async comprasPorProveedor(filters: PurchaseReportFilters) {
    const where: string[] = ["c.estado = 'REGISTRADA'"];
    const params: any[] = [];

    if (filters.proveedorId) {
      where.push('c.proveedor_id = ?');
      params.push(filters.proveedorId);
    }
    if (filters.productoId) {
      where.push('dc.producto_id = ?');
      params.push(filters.productoId);
    }
    if (filters.fechaInicio) {
      where.push(`${sqlCastDate(this.dbDialect, 'c.fecha_compra')} >= ?`);
      params.push(filters.fechaInicio);
    }
    if (filters.fechaFin) {
      where.push(`${sqlCastDate(this.dbDialect, 'c.fecha_compra')} <= ?`);
      params.push(filters.fechaFin);
    }

    const sql = `
      SELECT
        c.id AS compra_id,
        c.fecha_compra,
        c.numero_documento,
        c.total AS compra_total,
        c.estado AS compra_estado,
        p.id AS proveedor_id,
        p.nombre AS proveedor_nombre,
        pr.id AS producto_id,
        pr.codigo AS producto_codigo,
        pr.nombre AS producto_nombre,
        dc.id AS detalle_compra_id,
        dc.cantidad,
        dc.costo_unitario,
        dc.subtotal AS detalle_subtotal,
        l.id AS lote_id,
        l.numero_lote
      FROM compras c
      INNER JOIN proveedores p ON p.id = c.proveedor_id
      INNER JOIN detalles_compra dc ON dc.compra_id = c.id
      INNER JOIN productos pr ON pr.id = dc.producto_id
      LEFT JOIN lotes_inventario l ON l.detalle_compra_id = dc.id
      WHERE ${where.join(' AND ')}
      ORDER BY c.fecha_compra DESC, c.id DESC, p.nombre ASC, pr.nombre ASC, dc.id ASC
    `;

    return dbQuery(this.ds, this.dbDialect, sql, params);
  }
}
