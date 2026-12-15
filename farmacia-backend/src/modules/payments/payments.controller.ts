import { Body, Controller, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { UsersService } from '../users/users.service.js';
import { CreatePaymentDto, CreateRefundDto, UpdatePaymentStateDto } from './dto/payment.dto.js';

@Controller('pagos')
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(private readonly service: PaymentsService, private readonly usersService: UsersService) {}

  private async isAdmin(req: any) {
    return req.user?.type === 'user' && (await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'));
  }

  @Post()
  async create(@Body() dto: CreatePaymentDto, @Req() req: any) {
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.create(dto);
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
    const payment = await this.service.findOne(id);
    if (req.user?.type === 'customer') {
      if (!payment.venta_id) throw new ForbiddenException('Acceso denegado');
      const ok = await this.service.saleBelongsToCustomer(payment.venta_id, req.user.sub);
      if (!ok) throw new ForbiddenException('Acceso denegado');
      return payment;
    }
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return payment;
  }

  @Patch(':id/estado')
  async updateState(@Param('id', ParseIntPipe) id: number, @Body() body: UpdatePaymentStateDto, @Req() req: any) {
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.updateState(id, body.estado);
  }

  @Post('reembolsos')
  async refund(@Body() dto: CreateRefundDto, @Req() req: any) {
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    const usuarioId = req.user?.type === 'user' ? req.user.sub : undefined;
    return this.service.createRefund(dto, usuarioId);
  }
}
