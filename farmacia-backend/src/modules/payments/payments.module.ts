import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PaymentsService } from './payments.service.js';
import { PaymentsController } from './payments.controller.js';
import { Payment } from './entities/payment.entity.js';
import { PaymentEvent } from './entities/payment-event.entity.js';
import { Refund } from './entities/refund.entity.js';
import { Sale } from '../sales/entities/sale.entity.js';
import { Order } from '../orders/entities/order.entity.js';
import { UsersModule } from '../users/users.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, PaymentEvent, Refund, Sale, Order]), JwtModule.register({}), UsersModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, RolesGuard],
  exports: [PaymentsService],
})
export class PaymentsModule {}
