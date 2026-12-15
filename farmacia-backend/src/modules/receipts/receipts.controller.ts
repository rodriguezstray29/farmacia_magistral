import { Controller, ForbiddenException, Get, Param, ParseIntPipe, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import PDFDocument from 'pdfkit';
import fs from 'node:fs';
import path from 'node:path';
import { ReceiptsService } from './receipts.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { UsersService } from '../users/users.service.js';

@Controller('comprobantes')
@UseGuards(JwtAuthGuard)
export class ReceiptsController {
  constructor(
    private readonly service: ReceiptsService,
    private readonly usersService: UsersService,
  ) {}

  private async isAdmin(req: any) {
    return req.user?.type === 'user' && (await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'));
  }

  @Post('venta/:ventaId')
  async create(@Param('ventaId', ParseIntPipe) ventaId: number, @Req() req: any) {
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.createFromSale(ventaId);
  }

  @Get()
  async findAll(@Req() req: any) {
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.findAll();
  }

  @Get('venta/:ventaId')
  async bySale(@Param('ventaId', ParseIntPipe) ventaId: number, @Req() req: any) {
    if (req.user?.type === 'customer') {
      const ok = await this.service.saleBelongsToCustomer(ventaId, req.user.sub);
      if (!ok) throw new ForbiddenException('Acceso denegado');
      return this.service.findBySale(ventaId);
    }
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.findBySale(ventaId);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const receipt = await this.service.findOne(id);
    if (req.user?.type === 'customer') {
      const ok = await this.service.saleBelongsToCustomer(receipt.venta_id, req.user.sub);
      if (!ok) throw new ForbiddenException('Acceso denegado');
      return receipt;
    }
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return receipt;
  }

  @Get(':id/pdf')
  async pdf(@Param('id', ParseIntPipe) id: number, @Req() req: any, @Res() res: Response) {
    const receipt = await this.service.findOne(id);
    if (req.user?.type === 'customer') {
      const ok = await this.service.saleBelongsToCustomer(receipt.venta_id, req.user.sub);
      if (!ok) throw new ForbiddenException('Acceso denegado');
    } else if (!(await this.isAdmin(req))) {
      throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    }

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="comprobante-${receipt.id}.pdf"`);
    doc.pipe(res);

    const regularFont = 'C:/Windows/Fonts/arial.ttf';
    const boldFont = 'C:/Windows/Fonts/arialbd.ttf';
    const hasArial = fs.existsSync(regularFont) && fs.existsSync(boldFont);
    const fontRegular = hasArial ? regularFont : 'Helvetica';
    const fontBold = hasArial ? boldFont : 'Helvetica-Bold';
    const logoCandidates = [
      path.resolve(process.cwd(), '..', 'farmacia-react', 'public', 'ImaginesDesign', 'Logo.png'),
      path.resolve(process.cwd(), 'public', 'ImaginesDesign', 'Logo.png'),
    ];
    const logo = logoCandidates.find((p) => fs.existsSync(p));

    if (logo) { try { doc.image(logo, 40, 35, { fit: [50, 50] }); } catch { /* ignore */ } }
    doc.fillColor('#0f766e').font(fontBold).fontSize(18).text('Farmacia Magistral', logo ? 100 : 40, 40);
    doc.fillColor('#18343b').font(fontBold).fontSize(13).text('Comprobante interno (no factura fiscal)', logo ? 100 : 40, 62);
    doc.moveDown(2);
    doc.fillColor('#333').font(fontRegular).fontSize(10);
    doc.text(`N° comprobante: ${receipt.numero_comprobante}`);
    doc.text(`Fecha de emisión: ${new Date(receipt.fecha_emision).toLocaleString('es-BO')}`);
    doc.text(`Venta ID: ${receipt.venta_id}`);
    doc.text(`Estado: ${receipt.estado}`);
    doc.text(`Tipo: ${receipt.tipo}`);
    doc.moveDown();
    doc.font(fontBold).text(`Subtotal: Bs ${Number(receipt.subtotal).toFixed(2)}`);
    doc.text(`Descuento: Bs ${Number(receipt.descuento).toFixed(2)}`);
    doc.text(`Total: Bs ${Number(receipt.total).toFixed(2)}`);
    doc.moveDown();
    doc.fillColor('#666').font(fontRegular).fontSize(9).text('Este documento es un comprobante interno del sistema. No constituye factura fiscal ni documento tributario.');
    doc.end();
  }
}
