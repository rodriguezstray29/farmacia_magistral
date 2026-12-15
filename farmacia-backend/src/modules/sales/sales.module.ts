import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { SalesService } from './sales.service.js';
import { SalesController } from './sales.controller.js';
import { Sale } from './entities/sale.entity.js';
import { SaleDetail } from './entities/sale-detail.entity.js';
import { Order } from '../orders/entities/order.entity.js';
import { OrderDetail } from '../orders/entities/order-detail.entity.js';
import { Reservation } from '../orders/entities/reservation.entity.js';
import { Batch } from '../inventory/entities/batch.entity.js';
import { StockMovement } from '../inventory/entities/stock-movement.entity.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { PointsTransaction } from '../promotions/entities/points-transaction.entity.js';
import { OrdersModule } from '../orders/orders.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Sale, SaleDetail, Order, OrderDetail, Reservation, Batch, StockMovement, Customer, PointsTransaction]), JwtModule.register({}), OrdersModule, UsersModule],
  controllers: [SalesController],
  providers: [SalesService, RolesGuard],
  exports: [SalesService],
})
export class SalesModule {}