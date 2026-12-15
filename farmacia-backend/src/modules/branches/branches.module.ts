import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Branch } from './entities/branch.entity.js';
import { BranchesController } from './branches.controller.js';
import { BranchesService } from './branches.service.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Branch]), JwtModule.register({}), UsersModule],
  controllers: [BranchesController],
  providers: [BranchesService],
  exports: [TypeOrmModule],
})
export class BranchesModule {}
