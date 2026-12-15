import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { CatalogService } from './catalog.service.js';
import { CategoriesController } from './categories.controller.js';
import { SuppliersController } from './suppliers.controller.js';
import { ProductsController } from './products.controller.js';
import { Category } from './entities/category.entity.js';
import { Supplier } from './entities/supplier.entity.js';
import { Product } from './entities/product.entity.js';
import { UsersModule } from '../users/users.module.js';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([Category, Supplier, Product]), JwtModule.register({}), UsersModule],
  controllers: [CategoriesController, SuppliersController, ProductsController],
  providers: [CatalogService, OptionalJwtAuthGuard],
  exports: [CatalogService],
})
export class CatalogModule {}