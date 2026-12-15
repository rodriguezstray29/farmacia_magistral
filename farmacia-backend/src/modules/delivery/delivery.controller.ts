import { Body, Controller, Get, Param, ParseIntPipe, Post, Req, UseGuards } from '@nestjs/common';
import { DeliveryService } from './delivery.service.js';
import { CreateAssignmentDto, AddEventDto } from './dto/delivery.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';

@Controller('entregas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
export class DeliveryController {
  constructor(private readonly service: DeliveryService) {}

  @Post('asignaciones')
  assign(@Body() dto: CreateAssignmentDto, @Req() req: any) {
    if (req.user?.type === 'user') dto.usuario_id = req.user.sub;
    return this.service.assign(dto);
  }

  @Post('eventos')
  addEvent(@Body() dto: AddEventDto, @Req() req: any) {
    if (req.user?.type === 'user') dto.usuario_id = req.user.sub;
    return this.service.addEvent(dto);
  }

  @Get('pedido/:pedidoId')
  findByOrder(@Param('pedidoId', ParseIntPipe) pedidoId: number) {
    return this.service.findByOrder(pedidoId);
  }

  @Get('asignacion/:id/eventos')
  events(@Param('id', ParseIntPipe) id: number) {
    return this.service.findEvents(id);
  }
}

