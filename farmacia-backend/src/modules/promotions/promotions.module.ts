import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PromotionsService } from './promotions.service.js';
import { PromotionsController, PromoCodesController, PointsController } from './promotions.controller.js';
import { Promotion } from './entities/promotion.entity.js';
import { PromotionProduct } from './entities/promotion-product.entity.js';
import { PromoCode } from './entities/promo-code.entity.js';
import { PromoCodeUse } from './entities/promo-code-use.entity.js';
import { PointsTransaction } from './entities/points-transaction.entity.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { UsersModule } from '../users/users.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([Promotion, PromotionProduct, PromoCode, PromoCodeUse, PointsTransaction, Customer]), JwtModule.register({}), UsersModule],
  controllers: [PromotionsController, PromoCodesController, PointsController],
  providers: [PromotionsService, RolesGuard],
  exports: [PromotionsService],
})
export class PromotionsModule {}