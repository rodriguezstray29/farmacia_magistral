import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { assertActiveAccount, getBearerToken, verifyAccessPayload } from './access-token-validation.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = getBearerToken(request);
    if (!token) {
      throw new UnauthorizedException('Token no proporcionado');
    }

    const payload = verifyAccessPayload(token, this.jwtService, this.config);
    await assertActiveAccount(payload, this.dataSource);

    request.user = {
      ...(typeof request.user === 'object' && request.user !== null ? request.user : {}),
      ...payload,
    };

    return true;
  }
}
