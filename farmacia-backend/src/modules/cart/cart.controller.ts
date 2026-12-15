import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { CartService } from './cart.service.js';
import { AddToCartDto, UpdateCartQtyDto } from './dto/cart.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';

@Controller('carrito')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly service: CartService) {}

  private getCustomerId(req: any): number {
    if (req.user?.type !== 'customer' || typeof req.user?.sub !== 'number') {
      throw new ForbiddenException('Solo un cliente autenticado puede acceder a su carrito');
    }
    return req.user.sub;
  }

  @Get()
  get(@Req() req: any) {
    const clienteId = this.getCustomerId(req);
    return this.service.getCart(clienteId);
  }

  @Post('items')
  add(@Body() dto: AddToCartDto, @Req() req: any) {
    dto.cliente_id = this.getCustomerId(req);
    return this.service.addItem(dto);
  }

  @Patch('items/:id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCartQtyDto, @Req() req: any) {
    const clienteId = this.getCustomerId(req);
    return this.service.updateQty(id, dto, clienteId);
  }

  @Delete('items/:id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const clienteId = this.getCustomerId(req);
    return this.service.removeItem(id, clienteId);
  }
}
