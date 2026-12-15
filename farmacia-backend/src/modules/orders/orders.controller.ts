import { BadRequestException, Body, Controller, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service.js';
import { CreateOrderDto, UpdateOrderStateDto } from './dto/order.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { UsersService } from '../users/users.service.js';

@Controller('pedidos')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly service: OrdersService, private readonly usersService: UsersService) {}

  private async isAdmin(req: any): Promise<boolean> {
    return req.user?.type === 'user' && (await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'));
  }

  @Post()
  create(@Body() dto: CreateOrderDto, @Req() req: any) {
    if (req.user?.type !== 'customer' || typeof req.user?.sub !== 'number') {
      throw new ForbiddenException('Solo un cliente autenticado puede crear pedidos');
    }
    dto.cliente_id = req.user.sub;
    return this.service.createFromCart(dto);
  }

  @Get()
  async findAll(@Query('clienteId') clienteId?: number, @Req() req?: any) {
    if (req?.user?.type === 'customer') return this.service.findByCustomer(req.user.sub);
    if (await this.isAdmin(req)) {
      if (clienteId) return this.service.findByCustomer(+clienteId);
      return this.service.findAll();
    }
    throw new ForbiddenException('No tiene permisos para consultar pedidos');
  }

  @Get('codigo/:codigo/detalle')
  async findOneDetailByCode(@Param('codigo') codigo: string, @Req() req: any) {
    if (req.user?.type !== 'customer' || typeof req.user?.sub !== 'number') {
      throw new ForbiddenException('Solo un cliente autenticado puede consultar el detalle de su pedido');
    }
    return this.service.findOneDetailForOwnerByCode(codigo, req.user.sub);
  }

  @Get(':id/detalle')
  async findOneDetail(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (!(await this.isAdmin(req))) {
      throw new ForbiddenException('No tiene permisos para consultar este pedido');
    }
    return this.service.findOneDetailForAdmin(id);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const order = await this.service.findOne(id);
    if (req.user?.type === 'customer' && order.cliente_id !== req.user.sub) {
      throw new ForbiddenException('No puede acceder a este pedido');
    }
    if (req.user?.type !== 'customer' && !(await this.isAdmin(req))) {
      throw new ForbiddenException('No tiene permisos para consultar este pedido');
    }
    return order;
  }

  @Patch(':id/estado')
  async updateState(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateOrderStateDto, @Req() req: any) {
    if (!(await this.isAdmin(req))) {
      throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    }
    const usuarioId = req.user?.type === 'user' ? req.user.sub : undefined;
    return this.service.updateState(id, dto, usuarioId);
  }

  @Post('reservas/liberar-vencidas')
  async releaseExpired(@Req() req: any) {
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.releaseExpiredReservations();
  }

  @Get(':id/whatsapp')
  async whatsapp(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const order = await this.service.findOne(id);
    if (req.user?.type === 'customer' && order.cliente_id !== req.user.sub) {
      throw new ForbiddenException('No puede acceder a este pedido');
    }
    if (req.user?.type !== 'customer' && !(await this.isAdmin(req))) {
      throw new ForbiddenException('No tiene permisos para consultar este pedido');
    }
    return this.service.getWhatsAppLink(id);
  }
}
