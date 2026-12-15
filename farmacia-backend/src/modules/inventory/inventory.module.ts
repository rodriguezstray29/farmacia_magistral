import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { InventoryService } from './inventory.service.js';
import { InventoryController } from './inventory.controller.js';
import { Purchase } from './entities/purchase.entity.js';
import { PurchaseDetail } from './entities/purchase-detail.entity.js';
import { Batch } from './entities/batch.entity.js';
import { StockMovement } from './entities/stock-movement.entity.js';
import { PurchasePayment } from './entities/purchase-payment.entity.js';
import { Branch } from '../branches/entities/branch.entity.js';
import { Supplier } from '../catalog/entities/supplier.entity.js';
import { Product } from '../catalog/entities/product.entity.js';
import { UsersModule } from '../users/users.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([Purchase, PurchaseDetail, Batch, StockMovement, PurchasePayment, Branch, Supplier, Product]), JwtModule.register({}), UsersModule],
  controllers: [InventoryController],
  providers: [InventoryService, RolesGuard],
  exports: [InventoryService],
})
export class InventoryModule {}