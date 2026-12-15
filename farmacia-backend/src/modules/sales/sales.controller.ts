import { Controller, ForbiddenException, Get, Param, ParseIntPipe, Post, Req, UseGuards } from '@nestjs/common';
import { SalesService } from './sales.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { OrdersService } from '../orders/orders.service.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UsersService } from '../users/users.service.js';

@Controller('ventas')
@UseGuards(JwtAuthGuard)
export class SalesController {
  constructor(
    private readonly service: SalesService,
    private readonly ordersService: OrdersService,
    private readonly usersService: UsersService,
  ) {}

  private async isAdmin(req: any) {
    return req.user?.type === 'user' && (await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'));
  }

  @Post('desde-pedido/:pedidoId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  async fromOrder(@Param('pedidoId', ParseIntPipe) pedidoId: number, @Req() req: any) {
    // RolesGuard + isAdmin implícito por rol ADMINISTRADOR: solo admin puede crear ventas desde pedido.
    return this.service.createFromOrder(pedidoId, req.user?.type === 'user' ? req.user.sub : undefined);
  }

  @Get()
  async findAll(@Req() req: any) {
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.findAll();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const sale = await this.service.findOne(id);
    if (req.user?.type === 'customer') {
      if (sale.cliente_id !== req.user.sub) throw new ForbiddenException('Acceso denegado');
      return sale;
    }
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return sale;
  }

  @Get(':id/detalles')
  async details(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const sale = await this.service.findOne(id);
    if (req.user?.type === 'customer') {
      if (sale.cliente_id !== req.user.sub) throw new ForbiddenException('Acceso denegado');
      return this.service.findDetails(id);
    }
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.findDetails(id);
  }

  @Get('cliente/:clienteId')
  async byCustomer(@Param('clienteId', ParseIntPipe) clienteId: number, @Req() req: any) {
    if (req.user?.type === 'customer') {
      if (req.user.sub !== clienteId) throw new ForbiddenException('No puede acceder a estas ventas');
      return this.service.findByCustomer(req.user.sub);
    }
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.findByCustomer(clienteId);
  }
}
