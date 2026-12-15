import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { DeliveryService } from './delivery.service.js';
import { DeliveryController } from './delivery.controller.js';
import { DeliveryPublicController } from './delivery-public.controller.js';
import { DeliveryAssignment } from './entities/delivery-assignment.entity.js';
import { DeliveryEvent } from './entities/delivery-event.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([DeliveryAssignment, DeliveryEvent]), JwtModule.register({}), UsersModule],
  controllers: [DeliveryController, DeliveryPublicController],
  providers: [DeliveryService, RolesGuard],
  exports: [DeliveryService],
})
export class DeliveryModule {}