import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import PDFDocument from 'pdfkit';
import fs from 'node:fs';
import path from 'node:path';
import { ReportsService, type PurchaseReportFilters } from './reports.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';

@Controller('reportes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  private async sendPdf(
    res: Response,
    title: string,
    rows: any[],
    filename: string,
    options?: { inline?: boolean },
  ) {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const disposition = options?.inline ? 'inline' : 'attachment';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
    doc.pipe(res);

    const regularFont = 'C:/Windows/Fonts/arial.ttf';
    const boldFont = 'C:/Windows/Fonts/arialbd.ttf';
    const hasArial = fs.existsSync(regularFont) && fs.existsSync(boldFont);
    const fontRegular = hasArial ? regularFont : 'Helvetica';
    const fontBold = hasArial ? boldFont : 'Helvetica-Bold';

    doc.font(fontBold).fontSize(18).text('Farmacia Magistral', { align: 'center' });
    doc.moveDown(0.5);
    doc.font(fontBold).fontSize(14).text(title, { align: 'center' });
    doc.font(fontRegular).fontSize(10).text(`Fecha de generaci��n: ${new Date().toLocaleString('es-BO')}`, { align: 'center' });
    doc.moveDown();

    if (!rows || rows.length === 0) {
      doc.fontSize(12).text('No hay datos para mostrar.');
      doc.end();
      return;
    }

    const columns = Object.keys(rows[0]);
    const colWidth = Math.floor((doc.page.width - doc.page.margins.left - doc.page.margins.right) / Math.max(columns.length, 1));

    doc.fontSize(9).font(fontBold);
    doc.text(columns.join(' | '), { width: doc.page.width - doc.page.margins.left - doc.page.margins.right });
    doc.moveDown(0.3);
    doc.font(fontRegular).fontSize(8);

    for (const row of rows) {
      const line = columns
        .map((c) => {
          const v = row[c];
          if (v === null || v === undefined) return '';
          if (v instanceof Date) return v.toISOString().slice(0, 10);
          return String(v);
        })
        .join(' | ');
      doc.text(line, { width: doc.page.width - doc.page.margins.left - doc.page.margins.right });
      if (doc.y > doc.page.height - doc.page.margins.bottom - 40) {
        doc.addPage();
        doc.fontSize(8);
      }
    }

    doc.moveDown();
    doc.fontSize(9).text(`Total registros: ${rows.length}`, { align: 'right' });
    doc.end();
  }

  private parsePurchaseFilters(query: any): { filters: PurchaseReportFilters; labels: { proveedor?: string; producto?: string; fechaInicio?: string; fechaFin?: string } } {
    const proveedorId = query.proveedorId ? Number(query.proveedorId) : undefined;
    const productoId = query.productoId ? Number(query.productoId) : undefined;
    const fechaInicio = typeof query.fechaInicio === 'string' && query.fechaInicio.trim() ? query.fechaInicio.trim().slice(0, 10) : undefined;
    const fechaFin = typeof query.fechaFin === 'string' && query.fechaFin.trim() ? query.fechaFin.trim().slice(0, 10) : undefined;
    return {
      filters: {
        proveedorId: Number.isFinite(proveedorId as number) && (proveedorId as number) > 0 ? proveedorId : undefined,
        productoId: Number.isFinite(productoId as number) && (productoId as number) > 0 ? productoId : undefined,
        fechaInicio,
        fechaFin,
      },
      labels: {
        proveedor: typeof query.proveedorNombre === 'string' && query.proveedorNombre.trim() ? query.proveedorNombre.trim() : undefined,
        producto: typeof query.productoNombre === 'string' && query.productoNombre.trim() ? query.productoNombre.trim() : undefined,
        fechaInicio,
        fechaFin,
      },
    };
  }

  private moneyBs(v: unknown) {
    const n = Number(v ?? 0);
    const safe = Number.isFinite(n) ? n : 0;
    return `Bs ${safe.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  private formatDate(value: any) {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
    return d.toLocaleDateString('es-BO');
  }

  private findLogoPath() {
    const candidates = [
      path.resolve(process.cwd(), '..', 'farmacia-react', 'public', 'ImaginesDesign', 'Logo.png'),
      path.resolve(process.cwd(), 'public', 'ImaginesDesign', 'Logo.png'),
      path.resolve(process.cwd(), '..', 'farmacia-react', 'dist', 'ImaginesDesign', 'Logo.png'),
    ];
    return candidates.find((p) => fs.existsSync(p)) ?? null;
  }

  private async sendPurchasesPdf(
    res: Response,
    rows: any[],
    filters: { proveedor?: string; producto?: string; fechaInicio?: string; fechaFin?: string },
    filename: string,
    options?: { inline?: boolean },
  ) {
    const doc = new PDFDocument({ margin: 36, size: 'A4', layout: 'landscape', bufferPages: true });
    const disposition = options?.inline ? 'inline' : 'attachment';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
    doc.pipe(res);

    const regularFont = 'C:/Windows/Fonts/arial.ttf';
    const boldFont = 'C:/Windows/Fonts/arialbd.ttf';
    const hasArial = fs.existsSync(regularFont) && fs.existsSync(boldFont);
    const fontRegular = hasArial ? regularFont : 'Helvetica';
    const fontBold = hasArial ? boldFont : 'Helvetica-Bold';

    const brand = '#0f766e';
    const brandSoft = '#ecfeff';
    const line = '#d7e3e6';
    const text = '#18343b';
    const muted = '#5b6f75';

    const pageLeft = () => doc.page.margins.left;
    const pageRight = () => doc.page.width - doc.page.margins.right;
    const usableWidth = () => pageRight() - pageLeft();

    const logo = this.findLogoPath();

    const drawHeader = () => {
      const top = 28;
      if (logo) {
        try { doc.image(logo, pageLeft(), top, { fit: [46, 46] }); } catch { /* ignore */ }
      }
      const titleX = pageLeft() + (logo ? 56 : 0);
      doc.fillColor(brand).font(fontBold).fontSize(18).text('Farmacia Magistral', titleX, top, { continued: false });
      doc.fillColor(text).font(fontBold).fontSize(13).text('Reporte de compras de medicamentos por proveedor', titleX, top + 22, {
        width: usableWidth() - (logo ? 56 : 0),
      });
      doc.fillColor(muted).font(fontRegular).fontSize(9).text(`Fecha de generación: ${new Date().toLocaleString('es-BO')}`, titleX, top + 40);

      const filterParts: string[] = [];
      filterParts.push(`Proveedor: ${filters.proveedor || 'Todos'}`);
      filterParts.push(`Medicamento: ${filters.producto || 'Todos'}`);
      filterParts.push(`Desde: ${filters.fechaInicio || '—'}`);
      filterParts.push(`Hasta: ${filters.fechaFin || '—'}`);
      doc.fillColor(muted).font(fontRegular).fontSize(8.5).text(`Filtros aplicados: ${filterParts.join('   |   ')}`, pageLeft(), top + 58, {
        width: usableWidth(),
      });

      doc.moveTo(pageLeft(), top + 74).lineTo(pageRight(), top + 74).strokeColor(line).lineWidth(1).stroke();
      doc.y = top + 84;
    };

    const columns = [
      { key: 'fecha', label: 'Fecha', width: 58 },
      { key: 'proveedor', label: 'Proveedor', width: 120 },
      { key: 'medicamento', label: 'Medicamento', width: 150 },
      { key: 'codigo', label: 'Código', width: 58 },
      { key: 'lote', label: 'Lote', width: 70 },
      { key: 'cantidad', label: 'Cant.', width: 38, align: 'right' as const },
      { key: 'costo', label: 'Costo unit.', width: 68, align: 'right' as const },
      { key: 'subtotal', label: 'Subtotal', width: 68, align: 'right' as const },
      { key: 'totalCompra', label: 'Total compra', width: 72, align: 'right' as const },
    ];
    // Adjust last column to fill width
    const totalCols = columns.reduce((s, c) => s + c.width, 0);
    const diff = usableWidth() - totalCols;
    if (diff !== 0) columns[2].width += diff;

    const drawTableHeader = () => {
      const y = doc.y;
      const h = 18;
      doc.save();
      doc.rect(pageLeft(), y, usableWidth(), h).fill(brand);
      doc.restore();
      let x = pageLeft();
      doc.fillColor('#ffffff').font(fontBold).fontSize(8);
      for (const col of columns) {
        doc.text(col.label, x + 3, y + 5, { width: col.width - 6, align: col.align ?? 'left', lineBreak: false });
        x += col.width;
      }
      doc.y = y + h;
    };

    const ensureSpace = (height: number) => {
      if (doc.y + height > doc.page.height - doc.page.margins.bottom - 20) {
        doc.addPage();
        drawHeader();
        drawTableHeader();
      }
    };

    drawHeader();

    if (!rows || rows.length === 0) {
      doc.fillColor(muted).font(fontRegular).fontSize(11).text('No hay compras registradas para los filtros seleccionados.', pageLeft(), doc.y + 10);
    } else {
      drawTableHeader();

      let totalCantidad = 0;
      let totalMonto = 0;
      const comprasIds = new Set<number>();

      rows.forEach((row, index) => {
        const values = {
          fecha: this.formatDate(row.fecha_compra),
          proveedor: String(row.proveedor_nombre ?? '-'),
          medicamento: String(row.producto_nombre ?? '-'),
          codigo: String(row.producto_codigo ?? '-'),
          lote: String(row.numero_lote ?? '-'),
          cantidad: String(Number(row.cantidad ?? 0)),
          costo: this.moneyBs(row.costo_unitario),
          subtotal: this.moneyBs(row.detalle_subtotal),
          totalCompra: this.moneyBs(row.compra_total),
        };
        totalCantidad += Number(row.cantidad ?? 0);
        totalMonto += Number(row.detalle_subtotal ?? 0);
        comprasIds.add(Number(row.compra_id));

        // estimate row height
        doc.font(fontRegular).fontSize(7.5);
        const heights = columns.map((c) => doc.heightOfString((values as any)[c.key] ?? '-', { width: c.width - 6 }));
        const rowH = Math.max(16, Math.max(...heights) + 6);
        ensureSpace(rowH + 2);

        const y = doc.y;
        if (index % 2 === 0) {
          doc.save();
          doc.rect(pageLeft(), y, usableWidth(), rowH).fill(brandSoft);
          doc.restore();
        }
        let x = pageLeft();
        doc.fillColor(text).font(fontRegular).fontSize(7.5);
        for (const col of columns) {
          doc.text((values as any)[col.key] ?? '-', x + 3, y + 3, { width: col.width - 6, align: col.align ?? 'left' });
          x += col.width;
        }
        doc.y = y + rowH;
        doc.moveTo(pageLeft(), doc.y).lineTo(pageRight(), doc.y).strokeColor(line).lineWidth(0.5).stroke();
      });

      ensureSpace(60);
      doc.moveDown(0.6);
      const summaryY = doc.y;
      doc.save();
      doc.roundedRect(pageLeft(), summaryY, usableWidth(), 42, 4).fill('#f8fafb').stroke(line);
      doc.restore();
      doc.fillColor(brand).font(fontBold).fontSize(9).text('Resumen', pageLeft() + 10, summaryY + 7);
      doc.fillColor(text).font(fontRegular).fontSize(9);
      doc.text(`Compras (registros de compra): ${comprasIds.size}`, pageLeft() + 10, summaryY + 22);
      doc.text(`Líneas/medicamentos: ${rows.length}`, pageLeft() + 220, summaryY + 22);
      doc.text(`Cantidad total comprada: ${totalCantidad}`, pageLeft() + 380, summaryY + 22);
      doc.fillColor(brand).font(fontBold).fontSize(10).text(`Monto total: ${this.moneyBs(totalMonto)}`, pageLeft() + 560, summaryY + 20, {
        width: usableWidth() - 570,
        align: 'right',
      });
    }

    // Page numbers
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      doc.fillColor(muted).font(fontRegular).fontSize(8).text(
        `Página ${i - range.start + 1} de ${range.count}`,
        pageLeft(),
        doc.page.height - doc.page.margins.bottom + 6,
        { width: usableWidth(), align: 'right' },
      );
    }

    doc.end();
  }

  @Get('stock-disponible') stock() { return this.service.stockDisponible(); }
  @Get('productos-por-vencer') expiring() { return this.service.productosPorVencer(); }
  @Get('ventas-diarias') ventasDiarias() { return this.service.ventasDiarias(); }
  @Get('ventas-mensuales') ventasMensuales() { return this.service.ventasMensuales(); }
  @Get('productos-mas-vendidos') top() { return this.service.productosMasVendidos(); }
  @Get('pedidos-pendientes') pedidos() { return this.service.pedidosPendientes(); }
  @Get('pagos-por-metodo') pagosMetodo() { return this.service.pagosPorMetodo(); }
  @Get('pagos-pendientes') pagosPend() { return this.service.pagosPendientes(); }
  @Get('ventas-por-sucursal') ventasSucursal() { return this.service.ventasPorSucursal(); }
  @Get('alertas-stock-minimo') alertas() { return this.service.alertasStockMinimo(); }
  @Get('clientes-frecuentes') clientes() { return this.service.clientesFrecuentes(); }

  @Get('ventas-mensuales/pdf')
  async ventasMensualesPdf(@Res() res: Response, @Query('download') download?: string) {
    const rows = await this.service.ventasMensuales();
    return this.sendPdf(res, 'Reporte de Ventas Mensuales', rows, 'ventas-mensuales.pdf', {
      inline: download !== '1' && download !== 'true',
    });
  }

  private parseSalesFilters(query: any) {
    const productoId = query.productoId ? Number(query.productoId) : undefined;
    const fechaInicio = typeof query.fechaInicio === 'string' && query.fechaInicio.trim() ? query.fechaInicio.trim().slice(0, 10) : undefined;
    const fechaFin = typeof query.fechaFin === 'string' && query.fechaFin.trim() ? query.fechaFin.trim().slice(0, 10) : undefined;
    const estado = typeof query.estado === 'string' && query.estado.trim() ? query.estado.trim().toUpperCase() : undefined;
    return {
      filters: {
        productoId: Number.isFinite(productoId as number) && (productoId as number) > 0 ? productoId : undefined,
        fechaInicio,
        fechaFin,
        estado,
      },
      labels: {
        producto: typeof query.productoNombre === 'string' && query.productoNombre.trim() ? query.productoNombre.trim() : undefined,
        fechaInicio,
        fechaFin,
        estado,
      },
    };
  }

  private async sendSalesPdf(
    res: Response,
    ventas: any[],
    productos: any[],
    filters: { producto?: string; fechaInicio?: string; fechaFin?: string; estado?: string },
    filename: string,
    options?: { inline?: boolean },
  ) {
    const doc = new PDFDocument({ margin: 36, size: 'A4', layout: 'landscape', bufferPages: true });
    const disposition = options?.inline ? 'inline' : 'attachment';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', disposition + '; filename="' + filename + '"');
    doc.pipe(res);

    const regularFont = 'C:/Windows/Fonts/arial.ttf';
    const boldFont = 'C:/Windows/Fonts/arialbd.ttf';
    const hasArial = fs.existsSync(regularFont) && fs.existsSync(boldFont);
    const fontRegular = hasArial ? regularFont : 'Helvetica';
    const fontBold = hasArial ? boldFont : 'Helvetica-Bold';

    const brand = '#0f766e';
    const brandSoft = '#ecfeff';
    const line = '#d7e3e6';
    const text = '#18343b';
    const muted = '#5b6f75';
    const pageLeft = () => doc.page.margins.left;
    const pageRight = () => doc.page.width - doc.page.margins.right;
    const usableWidth = () => pageRight() - pageLeft();
    const logo = this.findLogoPath();

    const drawHeader = () => {
      const top = 28;
      if (logo) { try { doc.image(logo, pageLeft(), top, { fit: [46, 46] }); } catch { /* ignore */ } }
      const titleX = pageLeft() + (logo ? 56 : 0);
      doc.fillColor(brand).font(fontBold).fontSize(18).text('Farmacia Magistral', titleX, top);
      doc.fillColor(text).font(fontBold).fontSize(13).text('Reporte de ventas', titleX, top + 22, { width: usableWidth() - (logo ? 56 : 0) });
      doc.fillColor(muted).font(fontRegular).fontSize(9).text('Fecha de generación: ' + new Date().toLocaleString('es-BO'), titleX, top + 40);
      const filterParts = [
        'Medicamento: ' + (filters.producto || 'Todos'),
        'Estado: ' + (filters.estado || 'Todos'),
        'Desde: ' + (filters.fechaInicio || '—'),
        'Hasta: ' + (filters.fechaFin || '—'),
      ];
      doc.fillColor(muted).font(fontRegular).fontSize(8.5).text('Filtros aplicados: ' + filterParts.join('   |   '), pageLeft(), top + 58, { width: usableWidth() });
      doc.moveTo(pageLeft(), top + 74).lineTo(pageRight(), top + 74).strokeColor(line).lineWidth(1).stroke();
      doc.y = top + 84;
    };

    const ensureSpace = (height: number) => {
      if (doc.y + height > doc.page.height - doc.page.margins.bottom - 24) {
        doc.addPage();
        drawHeader();
      }
    };

    const drawTable = (title: string, columns: Array<{ key: string; label: string; width: number; align?: 'left' | 'right' }>, rows: any[], mapRow: (r: any) => any) => {
      ensureSpace(40);
      doc.fillColor(brand).font(fontBold).fontSize(11).text(title, pageLeft(), doc.y);
      doc.moveDown(0.4);
      const totalCols = columns.reduce((sum, c) => sum + c.width, 0);
      const diff = usableWidth() - totalCols;
      if (diff !== 0) columns[0].width += diff;
      const drawHead = () => {
        const y = doc.y;
        const h = 18;
        doc.save(); doc.rect(pageLeft(), y, usableWidth(), h).fill(brand); doc.restore();
        let x = pageLeft();
        doc.fillColor('#fff').font(fontBold).fontSize(8);
        for (const col of columns) {
          doc.text(col.label, x + 3, y + 5, { width: col.width - 6, align: col.align ?? 'left', lineBreak: false });
          x += col.width;
        }
        doc.y = y + h;
      };
      drawHead();
      if (!rows.length) {
        ensureSpace(20);
        doc.fillColor(muted).font(fontRegular).fontSize(9).text('Sin registros.', pageLeft() + 3, doc.y + 6);
        doc.y += 20;
        return;
      }
      rows.forEach((row, index) => {
        const values = mapRow(row);
        doc.font(fontRegular).fontSize(7.5);
        const heights = columns.map((c) => doc.heightOfString(String((values as any)[c.key] ?? '-'), { width: c.width - 6 }));
        const rowH = Math.max(16, Math.max(...heights) + 6);
        if (doc.y + rowH > doc.page.height - doc.page.margins.bottom - 24) {
          doc.addPage();
          drawHeader();
          doc.fillColor(brand).font(fontBold).fontSize(11).text(title + ' (cont.)', pageLeft(), doc.y);
          doc.moveDown(0.4);
          drawHead();
        }
        const y = doc.y;
        if (index % 2 === 0) { doc.save(); doc.rect(pageLeft(), y, usableWidth(), rowH).fill(brandSoft); doc.restore(); }
        let x = pageLeft();
        doc.fillColor(text).font(fontRegular).fontSize(7.5);
        for (const col of columns) {
          doc.text(String((values as any)[col.key] ?? '-'), x + 3, y + 3, { width: col.width - 6, align: col.align ?? 'left' });
          x += col.width;
        }
        doc.y = y + rowH;
        doc.moveTo(pageLeft(), doc.y).lineTo(pageRight(), doc.y).strokeColor(line).lineWidth(0.5).stroke();
      });
    };

    drawHeader();

    const totalVentas = ventas.length;
    const cantidadProductos = ventas.reduce((sum, v) => sum + Number(v.cantidad_productos ?? 0), 0);
    const importeTotal = ventas.reduce((sum, v) => sum + Number(v.total ?? 0), 0);
    const ticketPromedio = totalVentas > 0 ? importeTotal / totalVentas : 0;

    ensureSpace(60);
    doc.save(); doc.roundedRect(pageLeft(), doc.y, usableWidth(), 42, 4).fill('#f8fafb').stroke(line); doc.restore();
    const sy = doc.y;
    doc.fillColor(brand).font(fontBold).fontSize(9).text('Resumen general', pageLeft() + 10, sy + 7);
    doc.fillColor(text).font(fontRegular).fontSize(9);
    doc.text('Total ventas: ' + totalVentas, pageLeft() + 10, sy + 22);
    doc.text('Cantidad productos vendidos: ' + cantidadProductos, pageLeft() + 150, sy + 22);
    doc.text('Importe total: ' + this.moneyBs(importeTotal), pageLeft() + 360, sy + 22);
    doc.text('Ticket promedio: ' + this.moneyBs(ticketPromedio), pageLeft() + 560, sy + 22);
    doc.y = sy + 52;

    drawTable('Detalle de ventas', [
      { key: 'fecha', label: 'Fecha', width: 62 },
      { key: 'venta', label: 'Venta', width: 45 },
      { key: 'pedido', label: 'Pedido', width: 85 },
      { key: 'cliente', label: 'Cliente', width: 130 },
      { key: 'productos', label: 'Productos vendidos', width: 220 },
      { key: 'cantidad', label: 'Cant.', width: 40, align: 'right' },
      { key: 'total', label: 'Total', width: 70, align: 'right' },
      { key: 'estado', label: 'Estado', width: 70 },
    ], ventas, (v) => ({
      fecha: this.formatDate(v.fecha_venta),
      venta: '#' + v.venta_id,
      pedido: v.codigo_pedido || (v.pedido_id ? '#' + v.pedido_id : '-'),
      cliente: v.cliente_nombre || '-',
      productos: v.productos || '-',
      cantidad: String(Number(v.cantidad_productos ?? 0)),
      total: this.moneyBs(v.total),
      estado: v.estado || '-',
    }));

    doc.moveDown(0.8);
    drawTable('Medicamentos vendidos', [
      { key: 'codigo', label: 'Código', width: 80 },
      { key: 'nombre', label: 'Medicamento', width: 260 },
      { key: 'cantidad', label: 'Cantidad vendida', width: 90, align: 'right' },
      { key: 'ventas', label: 'N° ventas', width: 70, align: 'right' },
      { key: 'importe', label: 'Importe total', width: 100, align: 'right' },
    ], productos, (p) => ({
      codigo: p.codigo || '-',
      nombre: p.nombre || '-',
      cantidad: String(Number(p.cantidad_vendida ?? 0)),
      ventas: String(Number(p.numero_ventas ?? 0)),
      importe: this.moneyBs(p.importe_total),
    }));

    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      doc.fillColor(muted).font(fontRegular).fontSize(8).text(
        'Página ' + (i - range.start + 1) + ' de ' + range.count,
        pageLeft(),
        doc.page.height - doc.page.margins.bottom + 6,
        { width: usableWidth(), align: 'right' },
      );
    }
    doc.end();
  }

  @Get('ventas-detalle')
  async ventasDetalle(@Query() query: any) {
    const { filters } = this.parseSalesFilters(query);
    const [ventas, productosVendidos] = await Promise.all([
      this.service.ventasDetalle(filters),
      this.service.ventasProductosVendidos(filters),
    ]);
    const totalVentas = ventas.length;
    const cantidadProductos = ventas.reduce((sum: number, v: any) => sum + Number(v.cantidad_productos ?? 0), 0);
    const importeTotal = ventas.reduce((sum: number, v: any) => sum + Number(v.total ?? 0), 0);
    const ticketPromedio = totalVentas > 0 ? importeTotal / totalVentas : 0;
    return { ventas, productosVendidos, resumen: { totalVentas, cantidadProductos, importeTotal, ticketPromedio } };
  }

  @Get('ventas-detalle/pdf')
  async ventasDetallePdf(@Res() res: Response, @Query() query: any) {
    const { filters, labels } = this.parseSalesFilters(query);
    const [ventas, productosVendidos] = await Promise.all([
      this.service.ventasDetalle(filters),
      this.service.ventasProductosVendidos(filters),
    ]);
    return this.sendSalesPdf(res, ventas, productosVendidos, labels, 'reporte-ventas.pdf', {
      inline: query.download !== '1' && query.download !== 'true',
    });
  }

  @Get('compras-proveedores')
  async comprasProveedores(@Query() query: any) {
    const { filters } = this.parsePurchaseFilters(query);
    return this.service.comprasPorProveedor(filters);
  }

  @Get('compras-proveedores/pdf')
  async comprasProveedoresPdf(@Res() res: Response, @Query() query: any) {
    const { filters, labels } = this.parsePurchaseFilters(query);
    const rows = await this.service.comprasPorProveedor(filters);
    const filename = 'reporte-compras-proveedores.pdf';
    return this.sendPurchasesPdf(res, rows, labels, filename, {
      inline: query.download !== '1' && query.download !== 'true',
    });
  }
}
