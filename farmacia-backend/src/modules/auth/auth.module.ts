import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { CaptchaService } from './captcha.service.js';
import { User } from '../users/entities/user.entity.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { Session } from './entities/session.entity.js';
import { PasswordResetToken } from './entities/password-reset-token.entity.js';
import { AuditLog } from '../audit/entities/audit-log.entity.js';
import { UsersModule } from '../users/users.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Customer, Session, PasswordResetToken, AuditLog]),
    JwtModule.register({}),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, CaptchaService, RolesGuard],
  exports: [AuthService],
})
export class AuthModule {}

