import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { OrdersService } from './orders.service.js';
import { OrdersController } from './orders.controller.js';
import { Order } from './entities/order.entity.js';
import { OrderDetail } from './entities/order-detail.entity.js';
import { OrderHistory } from './entities/order-history.entity.js';
import { Reservation } from './entities/reservation.entity.js';
import { Cart } from '../cart/entities/cart.entity.js';
import { CartDetail } from '../cart/entities/cart-detail.entity.js';
import { Product } from '../catalog/entities/product.entity.js';
import { Batch } from '../inventory/entities/batch.entity.js';
import { StockMovement } from '../inventory/entities/stock-movement.entity.js';
import { UsersModule } from '../users/users.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([Order, OrderDetail, OrderHistory, Reservation, Cart, CartDetail, Product, Batch, StockMovement]), JwtModule.register({}), UsersModule],
  controllers: [OrdersController],
  providers: [OrdersService, RolesGuard],
  exports: [OrdersService],
})
export class OrdersModule {}