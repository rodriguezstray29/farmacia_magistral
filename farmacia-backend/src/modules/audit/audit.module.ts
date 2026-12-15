import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { AuditService } from './audit.service.js';
import { AuditController } from './audit.controller.js';
import { AuditLog } from './entities/audit-log.entity.js';
import { UsersModule } from '../users/users.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLog]), JwtModule.register({}), UsersModule],
  controllers: [AuditController],
  providers: [AuditService, RolesGuard],
})
export class AuditModule {}
