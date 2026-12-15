import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { assertActiveAccount, getBearerToken, verifyAccessPayload } from './access-token-validation.js';

@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = getBearerToken(request);

    if (!token) {
      return true;
    }

    try {
      const payload = verifyAccessPayload(token, this.jwtService, this.config);
      await assertActiveAccount(payload, this.dataSource);
      request.user = {
        ...(typeof request.user === 'object' && request.user !== null ? request.user : {}),
        ...payload,
      };
    } catch {
      // Token inválido/expirado/malformado, tipo/sub inválido o cuenta inactiva/inexistente:
      // continuar como petición pública no autenticada, sin conceder privilegios.
    }

    return true;
  }
}
