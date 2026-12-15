import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { CartService } from './cart.service.js';
import { CartController } from './cart.controller.js';
import { Cart } from './entities/cart.entity.js';
import { CartDetail } from './entities/cart-detail.entity.js';
import { Product } from '../catalog/entities/product.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Cart, CartDetail, Product]), JwtModule.register({})],
  controllers: [CartController],
  providers: [CartService],
  exports: [CartService],
})
export class CartModule {}