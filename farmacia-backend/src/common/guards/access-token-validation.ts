import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { User } from '../../modules/users/entities/user.entity.js';
import { Customer } from '../../modules/customers/entities/customer.entity.js';

export type AccessTokenPayload = {
  sub?: unknown;
  type?: unknown;
  [key: string]: unknown;
};

export type ValidatedAccessPayload = {
  sub: number;
  type: 'user' | 'customer';
};

export function getBearerToken(request: any): string | null {
  const authHeader = request?.headers?.authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7);
}

function getJwtSecret(config: ConfigService): string {
  const secret = config.get<string>('JWT_SECRET');
  if (!secret || !String(secret).trim()) {
    throw new UnauthorizedException('Configuración JWT incompleta: falta JWT_SECRET en el entorno.');
  }
  return String(secret);
}

export function verifyAccessPayload(
  token: string,
  jwtService: JwtService,
  config: ConfigService,
): ValidatedAccessPayload {
  let payload: AccessTokenPayload;
  try {
    payload = jwtService.verify(token, {
      secret: getJwtSecret(config),
    }) as AccessTokenPayload;
  } catch (error) {
    if (error instanceof UnauthorizedException) throw error;
    throw new UnauthorizedException('Token inválido o expirado');
  }

  const type = payload?.type;
  const sub = payload?.sub;
  const subNumber =
    typeof sub === 'number'
      ? sub
      : typeof sub === 'string' && /^\d+$/.test(sub)
        ? Number(sub)
        : NaN;

  if ((type !== 'user' && type !== 'customer') || !Number.isInteger(subNumber) || subNumber <= 0) {
    throw new UnauthorizedException('Token inválido');
  }

  return { sub: subNumber, type };
}

export async function assertActiveAccount(
  payload: ValidatedAccessPayload,
  dataSource: DataSource,
): Promise<void> {
  if (payload.type === 'user') {
    const user = await dataSource.getRepository(User).findOne({
      where: { id: payload.sub },
      select: { id: true, activo: true },
    });
    if (!user || !user.activo) {
      throw new UnauthorizedException('Cuenta de usuario inválida o inactiva');
    }
    return;
  }

  const customer = await dataSource.getRepository(Customer).findOne({
    where: { id: payload.sub },
    select: { id: true, activo: true },
  });
  if (!customer || !customer.activo) {
    throw new UnauthorizedException('Cuenta de cliente inválida o inactiva');
  }
}
