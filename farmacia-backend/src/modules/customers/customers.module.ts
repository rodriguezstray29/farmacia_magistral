import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from './entities/customer.entity.js';
import { CustomersController } from './customers.controller.js';
import { CustomerAddressesController } from './customer-addresses.controller.js';
import { CustomersService } from './customers.service.js';
import { UsersModule } from '../users/users.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([Customer]), JwtModule.register({}), UsersModule],
  controllers: [CustomersController, CustomerAddressesController],
  providers: [CustomersService, RolesGuard],
})
export class CustomersModule {}
