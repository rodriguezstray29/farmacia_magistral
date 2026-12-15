import { Injectable, UnauthorizedException, ConflictException, HttpException, HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '../users/entities/user.entity.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { Session } from './entities/session.entity.js';
import { PasswordResetToken } from './entities/password-reset-token.entity.js';
import { AuditLog } from '../audit/entities/audit-log.entity.js';
import { RegisterUserDto } from './dto/register-user.dto.js';
import { RegisterCustomerDto } from './dto/register-customer.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'crypto';
import { CaptchaService } from './captcha.service.js';

type LoginAttemptState = { count: number; blockedUntil?: number };

@Injectable()
export class AuthService {
  private readonly loginAttempts = new Map<string, LoginAttemptState>();
  private readonly maxAttempts = 3;
  private readonly lockMinutes = 15;

  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Customer) private readonly customerRepo: Repository<Customer>,
    @InjectRepository(Session) private readonly sessionRepo: Repository<Session>,
    @InjectRepository(PasswordResetToken) private readonly resetRepo: Repository<PasswordResetToken>,
    @InjectRepository(AuditLog) private readonly auditRepo: Repository<AuditLog>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly captchaService: CaptchaService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private attemptKey(identifier: string): string {
    return identifier.trim().toLowerCase();
  }

  private async resolveLockKey(identifier: string): Promise<string> {
    const normalized = this.attemptKey(identifier);
    const user = await this.userRepo.findOne({ where: { nombre_usuario: identifier.trim() } });
    if (user) return `user:${user.id}`;
    const customer = await this.customerRepo.findOne({ where: [{ ci: identifier.trim() }, { correo_electronico: identifier.trim() }] });
    if (customer) return `customer:${customer.id}`;
    return `anon:${normalized}`;
  }

  private assertNotBlockedByKey(key: string) {
    const state = this.loginAttempts.get(key);
    if (!state?.blockedUntil) return;
    if (state.blockedUntil > Date.now()) {
      throw new HttpException('Demasiados intentos fallidos. Intente más tarde.', HttpStatus.TOO_MANY_REQUESTS);
    }
    this.loginAttempts.delete(key);
  }

  private registerFailedAttemptByKey(key: string) {
    const current = this.loginAttempts.get(key);
    const count = (current?.count ?? 0) + 1;
    if (count >= this.maxAttempts) {
      this.loginAttempts.set(key, { count, blockedUntil: Date.now() + this.lockMinutes * 60 * 1000 });
      return;
    }
    this.loginAttempts.set(key, { count });
  }

  private clearFailedAttemptsByKey(key: string) {
    this.loginAttempts.delete(key);
  }

  private async logAccess(params: {
    usuario_id?: number | null;
    cliente_id?: number | null;
    accion: 'INGRESO' | 'SALIDA';
    ip?: string | null;
    userAgent?: string | null;
    descripcion?: string;
  }) {
    await this.auditRepo.save(this.auditRepo.create({
      usuario_id: params.usuario_id ?? null,
      cliente_id: params.cliente_id ?? null,
      accion: params.accion,
      modulo: 'AUTENTICACION',
      entidad: params.usuario_id ? 'USUARIO' : 'CLIENTE',
      entidad_id: params.usuario_id ?? params.cliente_id ?? null,
      descripcion: params.descripcion ?? null,
      direccion_ip: params.ip ?? null,
      agente_usuario: params.userAgent ?? null,
    }));
  }

  async registerUser(dto: RegisterUserDto) {
    const exists = await this.userRepo.findOne({ where: { nombre_usuario: dto.nombre_usuario } });
    if (exists) throw new ConflictException('El nombre de usuario ya existe');
    const hash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create({
      nombre_completo: dto.nombre_completo,
      nombre_usuario: dto.nombre_usuario,
      correo_electronico: dto.correo_electronico ?? null,
      hash_contrasena: hash,
      telefono: dto.telefono ?? null,
      activo: dto.activo ?? true,
    });
    const saved = await this.userRepo.save(user);
    const { hash_contrasena, ...result } = saved;
    return result;
  }

  createCaptcha(ip?: string) {
    return this.captchaService.createChallenge(ip);
  }

  async registerCustomer(dto: RegisterCustomerDto, _meta?: { ip?: string }) {
    this.captchaService.verify(dto.captchaId, dto.captchaAnswer);
    const exists = await this.customerRepo.findOne({ where: { ci: dto.ci } });
    if (exists) throw new ConflictException('El CI ya est� registrado');
    const hash = await bcrypt.hash(dto.password, 10);
    const customer = this.customerRepo.create({
      ci: dto.ci,
      nombre_completo: dto.nombre_completo,
      telefono: dto.telefono,
      correo_electronico: dto.correo_electronico ?? null,
      hash_contrasena: hash,
      acepta_notificaciones: dto.acepta_notificaciones ?? true,
    });
    const saved = await this.customerRepo.save(customer);
    const { hash_contrasena, ...result } = saved;
    return result;
  }

  async validateUser(username: string, password: string): Promise<User | null> {
    const user = await this.userRepo.findOne({ where: { nombre_usuario: username, activo: true } });
    if (!user) return null;
    const ok = await bcrypt.compare(password, user.hash_contrasena);
    return ok ? user : null;
  }

  async validateCustomer(identifier: string, password: string): Promise<Customer | null> {
    const customer = await this.customerRepo.findOne({
      where: [{ ci: identifier }, { correo_electronico: identifier }],
    });
    if (!customer || !customer.activo) return null;
    const ok = await bcrypt.compare(password, customer.hash_contrasena);
    return ok ? customer : null;
  }

  async login(dto: LoginDto, meta?: { ip?: string; userAgent?: string }) {
    const lockKey = await this.resolveLockKey(dto.username);
    this.assertNotBlockedByKey(lockKey);
    this.captchaService.verify(dto.captchaId, dto.captchaAnswer);

    const user = await this.validateUser(dto.username, dto.password);
    if (user) {
      this.clearFailedAttemptsByKey(`user:${user.id}`);
      user.ultimo_acceso = new Date();
      await this.userRepo.save(user);
      const tokens = await this.issueTokens({ sub: user.id, type: 'user', username: user.nombre_usuario });
      await this.logAccess({ usuario_id: user.id, accion: 'INGRESO', ip: meta?.ip, userAgent: meta?.userAgent, descripcion: 'Inicio de sesión exitoso' });
      return tokens;
    }

    const customer = await this.validateCustomer(dto.username, dto.password);
    if (customer) {
      this.clearFailedAttemptsByKey(`customer:${customer.id}`);
      const tokens = await this.issueTokens({ sub: customer.id, type: 'customer', username: customer.ci });
      await this.logAccess({ cliente_id: customer.id, accion: 'INGRESO', ip: meta?.ip, userAgent: meta?.userAgent, descripcion: 'Inicio de sesión exitoso' });
      return tokens;
    }

    this.registerFailedAttemptByKey(lockKey);
    throw new UnauthorizedException('Credenciales inválidas');
  }

  private getJwtSecret(): string {
    const secret = this.config.get<string>('JWT_SECRET');
    if (!secret || !String(secret).trim()) {
      throw new UnauthorizedException('Configuración JWT incompleta: falta JWT_SECRET en el entorno.');
    }
    return String(secret);
  }

  private getJwtExpiresIn(): string {
    return this.config.get<string>('JWT_EXPIRES_IN', '15m') || '15m';
  }

  private async issueTokens(payload: { sub: number; type: string; username: string }) {
    const accessToken = this.jwtService.sign(payload, {
      secret: this.getJwtSecret(),
      expiresIn: this.getJwtExpiresIn(),
    } as any);
    const refreshToken = randomBytes(40).toString('hex');
    const tokenHash = this.hashToken(refreshToken);
    const session = this.sessionRepo.create({
      usuario_id: payload.type === 'user' ? payload.sub : null,
      cliente_id: payload.type === 'customer' ? payload.sub : null,
      token_hash: tokenHash,
      fecha_expiracion: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    await this.sessionRepo.save(session);
    return { accessToken, refreshToken };
  }

  async refresh(dto: RefreshTokenDto) {
    const hash = this.hashToken(dto.refreshToken);
    const session = await this.sessionRepo.findOne({ where: { token_hash: hash } });
    if (!session || session.fecha_revocacion || session.fecha_expiracion < new Date()) {
      throw new UnauthorizedException('Refresh token inválido o expirado');
    }
    const payload =
      session.usuario_id !== null
        ? { sub: session.usuario_id, type: 'user' }
        : { sub: session.cliente_id!, type: 'customer' };
    const accessToken = this.jwtService.sign(payload, {
      secret: this.getJwtSecret(),
      expiresIn: this.getJwtExpiresIn(),
    } as any);
    return { accessToken };
  }

  async logout(refreshToken: string, meta?: { ip?: string; userAgent?: string }) {
    const hash = this.hashToken(refreshToken);
    const session = await this.sessionRepo.findOne({ where: { token_hash: hash } });
    await this.sessionRepo.update({ token_hash: hash }, { fecha_revocacion: new Date() });
    if (session) {
      await this.logAccess({
        usuario_id: session.usuario_id,
        cliente_id: session.cliente_id,
        accion: 'SALIDA',
        ip: meta?.ip,
        userAgent: meta?.userAgent,
        descripcion: 'Cierre de sesión',
      });
    }
    return { ok: true };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const generic = { message: 'Si la cuenta existe, se generó una solicitud de recuperación.' };
    const identifier = dto.identifier.trim();
    const user = await this.userRepo.findOne({ where: [{ nombre_usuario: identifier }, { correo_electronico: identifier }] });
    const customer = user ? null : await this.customerRepo.findOne({ where: [{ ci: identifier }, { correo_electronico: identifier }] });

    const target = user ? { usuario_id: user.id, cliente_id: null as number | null } : customer ? { usuario_id: null as number | null, cliente_id: customer.id } : null;
    if (!target) return generic;

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    await this.resetRepo.save(this.resetRepo.create({
      usuario_id: target.usuario_id,
      cliente_id: target.cliente_id,
      token_hash: tokenHash,
      fecha_expiracion: new Date(Date.now() + 15 * 60 * 1000),
      fecha_uso: null,
    }));

    // Preparación despliegue: por defecto se mantiene comportamiento actual (dev/demo).
    // En producción se recomienda EXPOSE_RESET_TOKEN_IN_RESPONSE=false para no exponer el token.
    const exposeResetToken = (this.config.get<string>('EXPOSE_RESET_TOKEN_IN_RESPONSE', 'true') ?? 'true').toLowerCase() === 'true';
    if (exposeResetToken) {
      return { ...generic, resetToken: rawToken, expiresInMinutes: 15 };
    }
    return generic;
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = this.hashToken(dto.token);
    const record = await this.resetRepo.findOne({ where: { token_hash: tokenHash } });
    if (!record || record.fecha_uso || record.fecha_expiracion < new Date()) {
      throw new UnauthorizedException('Token de recuperación inválido o expirado');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    if (record.usuario_id) {
      await this.userRepo.update({ id: record.usuario_id }, { hash_contrasena: passwordHash });
    } else if (record.cliente_id) {
      await this.customerRepo.update({ id: record.cliente_id }, { hash_contrasena: passwordHash });
    } else {
      throw new UnauthorizedException('Token de recuperación inválido o expirado');
    }

    record.fecha_uso = new Date();
    await this.resetRepo.save(record);
    return { ok: true, message: 'Contraseña actualizada correctamente.' };
  }
}
