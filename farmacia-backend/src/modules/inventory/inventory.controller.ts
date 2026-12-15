import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { InventoryService } from './inventory.service.js';
import { CreatePurchaseDto, AdjustStockDto, CreateOpeningInventoryDto, CreatePurchasePaymentDto } from './dto/purchase.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';

@Controller('inventario')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
export class InventoryController {
  constructor(private readonly service: InventoryService) {}

  @Post('compras')
  registerPurchase(@Body() dto: CreatePurchaseDto, @Req() req: any) {
    dto.usuario_id = req.user.sub;
    return this.service.registerPurchase(dto);
  }

  @Get('compras')
  findAllPurchases() {
    return this.service.findAllPurchases();
  }

  @Get('compras/:id')
  findOnePurchase(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOnePurchase(id);
  }

  @Get('compras/:id/pagos')
  findPurchasePayments(@Param('id', ParseIntPipe) id: number) {
    return this.service.findPurchasePayments(id);
  }

  @Post('compras/:id/pagos')
  createPurchasePayment(@Param('id', ParseIntPipe) id: number, @Body() dto: CreatePurchasePaymentDto, @Req() req: any) {
    dto.usuario_id = req.user.sub;
    return this.service.createPurchasePayment(id, dto);
  }

  @Patch('compras/pagos/:pagoId/confirmar')
  confirmPurchasePayment(@Param('pagoId', ParseIntPipe) pagoId: number, @Req() req: any) {
    return this.service.confirmPurchasePayment(pagoId, req.user.sub);
  }

  @Patch('compras/pagos/:pagoId/anular')
  cancelPurchasePayment(@Param('pagoId', ParseIntPipe) pagoId: number) {
    return this.service.cancelPurchasePayment(pagoId);
  }

  @Get('stock/:sucursalId/:productoId')
  getStock(@Param('sucursalId', ParseIntPipe) sucursalId: number, @Param('productoId', ParseIntPipe) productoId: number) {
    return this.service.getStock(sucursalId, productoId);
  }

  @Get('lotes/fefo/:productoId/:sucursalId')
  fefo(@Param('productoId', ParseIntPipe) productoId: number, @Param('sucursalId', ParseIntPipe) sucursalId: number) {
    return this.service.findBatchesFEFO(productoId, sucursalId);
  }

  @Get('lotes')
  findBatches(
    @Query('sucursalId') sucursalId?: string,
    @Query('productoId') productoId?: string,
    @Query('estado') estado?: string,
  ) {
    return this.service.findBatches({
      sucursalId: sucursalId ? Number(sucursalId) : undefined,
      productoId: productoId ? Number(productoId) : undefined,
      estado: estado || undefined,
    });
  }

  @Get('movimientos')
  findMovements(
    @Query('sucursalId') sucursalId?: string,
    @Query('productoId') productoId?: string,
    @Query('loteId') loteId?: string,
    @Query('tipo') tipo?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findMovements({
      sucursalId: sucursalId ? Number(sucursalId) : undefined,
      productoId: productoId ? Number(productoId) : undefined,
      loteId: loteId ? Number(loteId) : undefined,
      tipo: tipo || undefined,
      desde: desde || undefined,
      hasta: hasta || undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post('apertura')
  createOpening(@Body() dto: CreateOpeningInventoryDto, @Req() req: any) {
    dto.usuario_id = req.user.sub;
    return this.service.createOpeningInventory(dto);
  }

  @Post('ajustes')
  adjust(@Body() dto: AdjustStockDto, @Req() req: any) {
    dto.usuario_id = req.user.sub;
    return this.service.adjustStock(dto);
  }

  @Get('estadisticas')
  stats(
    @Query('sucursalId') sucursalId?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.service.getStats({
      sucursalId: sucursalId ? Number(sucursalId) : undefined,
      desde: desde || undefined,
      hasta: hasta || undefined,
    });
  }

  @Get('alertas/vencimiento')
  expiring(@Query('days') days = 90) {
    return this.service.expiringSoon(+days);
  }

  @Get('alertas/stock-minimo')
  lowStock() {
    return this.service.lowStock();
  }
}
