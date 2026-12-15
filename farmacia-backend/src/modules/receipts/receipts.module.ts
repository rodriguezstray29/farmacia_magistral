import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { ReceiptsService } from './receipts.service.js';
import { ReceiptsController } from './receipts.controller.js';
import { Receipt } from './entities/receipt.entity.js';
import { Sale } from '../sales/entities/sale.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Receipt, Sale]), JwtModule.register({}), UsersModule],
  controllers: [ReceiptsController],
  providers: [ReceiptsService, RolesGuard],
  exports: [ReceiptsService],
})
export class ReceiptsModule {}