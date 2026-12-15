import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service.js';
import { UsersController } from './users.controller.js';
import { User } from './entities/user.entity.js';
import { UserRole } from './entities/user-role.entity.js';
import { Role } from '../roles/entities/role.entity.js';
import { UserBranch } from './entities/user-branch.entity.js';
import { Branch } from '../branches/entities/branch.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserRole, Role, UserBranch, Branch]), JwtModule.register({})],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}