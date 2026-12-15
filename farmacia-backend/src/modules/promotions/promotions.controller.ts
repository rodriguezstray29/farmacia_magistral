import { Body, Controller, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { PromotionsService } from './promotions.service.js';
import { CreatePromotionDto, CreatePromoCodeDto, CreditPointsDto, RedeemPointsDto, UpdatePromotionDto, UsePromoCodeDto } from './dto/promotion.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { UsersService } from '../users/users.service.js';

@Controller('promociones')
export class PromotionsController {
  constructor(private readonly service: PromotionsService, private readonly usersService: UsersService) {}

  @Get()
  findAllActive() { return this.service.findAllActive(); }

  @Get('admin')
  @UseGuards(JwtAuthGuard)
  async findAllAdmin(@Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.findAllAdmin();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) { return this.service.findOne(id); }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() dto: CreatePromotionDto, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePromotionDto, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.update(id, dto);
  }

  @Post(':id/desactivar')
  @UseGuards(JwtAuthGuard)
  async deactivate(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.deactivate(id);
  }

  @Post(':id/activar')
  @UseGuards(JwtAuthGuard)
  async activate(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.activate(id);
  }

  @Post(':id/productos/:productoId')
  @UseGuards(JwtAuthGuard)
  async associate(@Param('id', ParseIntPipe) id: number, @Param('productoId', ParseIntPipe) productoId: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.associateProduct(id, productoId);
  }
}

@Controller('codigos-promocionales')
export class PromoCodesController {
  constructor(private readonly service: PromotionsService, private readonly usersService: UsersService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(@Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.findAllCodes();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() dto: CreatePromoCodeDto, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.createCode(dto);
  }

  @Get('validar/:codigo')
  validate(@Param('codigo') codigo: string) { return this.service.validateCode(codigo); }

  @Patch(':id/desactivar')
  @UseGuards(JwtAuthGuard)
  async deactivate(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.deactivateCode(id);
  }

  @Patch(':id/activar')
  @UseGuards(JwtAuthGuard)
  async activate(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.activateCode(id);
  }

  @Post('usar')
  @UseGuards(JwtAuthGuard)
  use(@Body() body: UsePromoCodeDto, @Req() req: any) {
    if (req.user?.type === 'customer') body.cliente_id = req.user.sub;
    if (!body.cliente_id) throw new ForbiddenException('cliente_id requerido');
    return this.service.useCode(body.codigo, body.cliente_id, body.pedido_id, body.venta_id, body.descuento);
  }
}

@Controller('puntos')
export class PointsController {
  constructor(private readonly service: PromotionsService, private readonly usersService: UsersService) {}

  @Get(':clienteId')
  @UseGuards(JwtAuthGuard)
  get(@Param('clienteId', ParseIntPipe) clienteId: number, @Req() req: any) {
    const cid = req.user?.type === 'customer' ? req.user.sub : clienteId;
    return this.service.getPoints(cid);
  }

  @Get(':clienteId/historial')
  @UseGuards(JwtAuthGuard)
  history(@Param('clienteId', ParseIntPipe) clienteId: number, @Req() req: any) {
    const cid = req.user?.type === 'customer' ? req.user.sub : clienteId;
    return this.service.pointsHistory(cid);
  }

  @Post('acreditar')
  @UseGuards(JwtAuthGuard)
  async credit(@Body() body: CreditPointsDto, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.creditPoints(body.cliente_id, body.venta_id, body.puntos, body.descripcion);
  }

  @Post('canjear')
  @UseGuards(JwtAuthGuard)
  redeem(@Body() dto: RedeemPointsDto, @Req() req: any) {
    if (req.user?.type === 'customer') dto.cliente_id = req.user.sub;
    return this.service.redeemPoints(dto);
  }
}